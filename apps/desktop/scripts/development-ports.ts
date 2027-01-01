/**
 * Loopback port preflight for the source Desktop launcher.
 *
 * A second `desktop:prod`/`desktop:dev` launch must not reuse the Host an
 * earlier window already published. The Electron single-instance lock focuses
 * that earlier window instead of starting a new Host, and the earlier Host keeps
 * serving the plugin snapshots it published at its own start — the new window
 * then renders the previous build (the symptom: "the new dialog is still the
 * old implementation"). {@link ./development-lane-instance.ts} replaces the
 * window this launcher started itself; this module owns the probe and the
 * failure a port held by any other process produces.
 *
 * @module apps/desktop/scripts/development-ports
 */

import { createServer } from 'node:net'
import { BRAND_PORT_BLOCK, type DesktopBrand } from './brand-manifest.mjs'

/** Loopback host every development Host binds. */
const LOOPBACK_HOST = '127.0.0.1'

/** Source Desktop lane one launch belongs to. */
export type DevelopmentLane = 'development' | 'online'

/** Inspector ports one source lane exposes. */
export interface LaneInspectorPorts {
  /** Main-process Node inspector behind `--inspect`. */
  readonly main: number
  /** Renderer DevTools remote debugging port. */
  readonly renderer: number
  /** Desktop Host inspector. */
  readonly host: number
}

/** Every loopback port one brand's two source lanes use. */
export interface DevelopmentLanePorts {
  /** Web ports the lanes serve the Web application on. */
  readonly web: {
    /** Port of the `dev:desktop` lane. */
    readonly development: number
    /** Port of the `dev:desktop:online` lane. */
    readonly online: number
  }
  /** Inspector ports of each lane. */
  readonly inspectors: {
    /** Inspector ports of the `dev:desktop` lane. */
    readonly development: LaneInspectorPorts
    /** Inspector ports of the `dev:desktop:online` lane. */
    readonly online: LaneInspectorPorts
  }
}

/**
 * Ports of the two source lanes, taken from the brand's nine-port block:
 *
 * | Offset | Owner |
 * | --- | --- |
 * | `+0` | Installed shell, Web application (`desktop.webPort`) |
 * | `+1` | `dev:desktop` Web application |
 * | `+2` | `dev:desktop:online` Web application |
 * | `+3`-`+5` | `dev:desktop` main, renderer, Host inspectors |
 * | `+6`-`+8` | `dev:desktop:online` main, renderer, Host inspectors |
 *
 * @param brand - Brand this checkout runs as.
 * @returns Web and inspector ports of each lane.
 */
export function developmentLanePorts(brand: DesktopBrand): DevelopmentLanePorts {
  const base = brand.desktop.webPort
  const inspectors = (offset: number): LaneInspectorPorts => ({
    main: base + offset,
    renderer: base + offset + 1,
    host: base + offset + 2,
  })
  return {
    web: { development: base + 1, online: base + 2 },
    inspectors: { development: inspectors(3), online: inspectors(6) },
  }
}

/**
 * Probe whether a loopback TCP port is already served.
 * @param port - the candidate TCP port.
 * @returns whether another process currently listens on it.
 * @throws When the probe itself fails for a reason other than `EADDRINUSE`.
 */
export async function probeLoopbackPort(port: number): Promise<boolean> {
  return await new Promise<boolean>((resolve, reject) => {
    const server = createServer()
    server.once('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        resolve(true)
        return
      }
      reject(error)
    })
    server.once('listening', () => {
      server.close(() => { resolve(false) })
    })
    server.listen({ port, host: LOOPBACK_HOST, exclusive: true })
  })
}

/**
 * Web port one source lane binds, and the inherited value it refused, when any.
 */
export interface ResolvedLaneWebPort {
  /** Port the lane binds. */
  readonly port: number
  /** Port an inherited `DSH_DESKTOP_HOST_WEB_PORT` named inside a brand block; undefined when accepted or absent. */
  readonly refused?: number
}

/** Inputs of {@link resolveDevelopmentLaneWebPort}. */
export interface ResolveDevelopmentLaneWebPortOptions {
  /** Brand this checkout runs as. */
  readonly brand: DesktopBrand
  /** Lane whose Web port is resolved. */
  readonly lane: DevelopmentLane
  /** Launch environment; read for `DSH_DESKTOP_HOST_WEB_PORT`. */
  readonly environment: Record<string, string | undefined>
  /** Every brand this checkout ships, whose blocks name installed applications' ports. */
  readonly brands: readonly DesktopBrand[]
}

/**
 * Resolve the Web port one source lane binds.
 *
 * A packaged application exports the port it serves (`DSH_DESKTOP_HOST_WEB_PORT`)
 * into every child process, so a terminal started from one carries that
 * application's installed port. Adopting it would point this lane at the
 * installed application's listener — a port this launch may not take, and the
 * reason a second launch used to render the previous build — so a value inside
 * any brand's port block is refused and the lane keeps the port its own brand
 * gives it. A value outside every block stays an explicit override, as does an
 * absent one.
 * @param options - Brand, lane, launch environment and the shipped brand set.
 * @returns the port this lane binds and the inherited value it refused.
 * @throws When `DSH_DESKTOP_HOST_WEB_PORT` is set to something that is not a port.
 */
export function resolveDevelopmentLaneWebPort(options: ResolveDevelopmentLaneWebPortOptions): ResolvedLaneWebPort {
  const lanePort = developmentLanePorts(options.brand).web[options.lane]
  const configured = options.environment.DSH_DESKTOP_HOST_WEB_PORT
  if (configured === undefined || configured === '') return { port: lanePort }
  const port = Number(configured)
  if (!Number.isSafeInteger(port) || port < 1 || port > 65_535) {
    throw new Error('desktop development: DSH_DESKTOP_HOST_WEB_PORT must be an integer from 1 through 65535')
  }
  if (port === lanePort) return { port: lanePort }
  const insideBrandBlock = options.brands.some(candidate => port >= candidate.desktop.webPort
    && port < candidate.desktop.webPort + BRAND_PORT_BLOCK)
  return insideBrandBlock ? { port: lanePort, refused: port } : { port }
}

/**
 * Describe a lane port held by a process this launch does not own.
 * @param lane - lane whose Web port is taken.
 * @param port - the taken TCP port.
 * @returns the error the launch fails with.
 */
export function lanePortInUseError(lane: DevelopmentLane, port: number): Error {
  return new Error(
    `desktop development: the ${lane} lane web port ${port} is already in use by a process this launch does not own; `
    + 'quit it and start again, otherwise this launch attaches to the older Host and renders the plugin build it '
    + 'published when it started',
  )
}

/**
 * Fail the launch when another process already owns the lane's Web port.
 * @param options - lane and port the launch is about to bind.
 * @param options.lane - lane whose Web port must be free.
 * @param options.port - the candidate TCP port.
 * @throws The {@link lanePortInUseError} describing the taken port.
 */
export async function assertDevelopmentLanePortFree(options: { lane: DevelopmentLane; port: number }): Promise<void> {
  if (await probeLoopbackPort(options.port)) throw lanePortInUseError(options.lane, options.port)
}
