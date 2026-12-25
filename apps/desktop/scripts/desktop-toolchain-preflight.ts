/**
 * Probe the external tools a packaging run will shell out to, before it starts.
 *
 * The packaging sequence reaches its first archive step minutes in, and its
 * first installer step later still, so a tool that is absent or behaves
 * differently than the scripts assume wastes a whole run. Each probe here
 * exercises the specific behaviour the run depends on rather than merely
 * checking that the executable resolves.
 */

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { promisify } from 'node:util'

import { nativeBuildEnvironment } from './native-package-builds.mjs'
import { scrubWindowsSigningEnvironment } from './windows-sign.mjs'

const run = promisify(execFile)

/**
 * FORK DIVERGENCE: environment variable that names an explicit Visual Studio
 * installation root. The shipped lane locates Visual Studio through
 * `vswhere.exe`, which reads the Visual Studio Installer's registered instances;
 * a Build Tools layout copied to a local directory is not registered there, so
 * `vswhere -all` reports nothing while `cl.exe` and `vcvars32.bat` are present
 * and working. This variable lets a Windows packaging host name that root
 * instead of registering a machine-wide instance.
 */
export const DESKTOP_VS_INSTALLATION_PATH_ENV = 'DSH_DESKTOP_VS_INSTALLATION_PATH'

/** One tool the packaging run requires, and what went wrong with it. */
export interface DesktopToolchainProbeFailure {
  readonly tool: string
  readonly detail: string
}

async function probeTar(): Promise<string | undefined> {
  // GNU tar reads the colon in an absolute Windows path as a remote-host separator, which the
  // release scripts avoid by running beside the archive; this probe confirms the archive reader works there.
  const directory = await mkdtemp(join(tmpdir(), 'dsh-tar-probe-'))
  try {
    const member = join(directory, 'probe.txt')
    await writeFile(member, 'probe\n')
    const archive = join(directory, 'probe.tar.gz')
    await run('tar', ['-czf', basename(archive), basename(member)], { cwd: directory, windowsHide: true, timeout: 20_000 })
    const listed = await run('tar', ['-tzf', basename(archive)], { cwd: dirname(archive), windowsHide: true, timeout: 20_000 })
    if (!listed.stdout.includes('probe.txt')) return `tar listed ${JSON.stringify(listed.stdout)} instead of the archived member`
    return undefined
  }
  catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
  finally {
    await rm(directory, { recursive: true, force: true })
  }
}

/** The C# helper is published with C# 14, which only the .NET 10 SDK accepts. */
const REQUIRED_DOTNET_SDK_MAJOR = 10

/**
 * Resolve the `dotnet` host exactly as the C# helper build does
 * (`packages/experimental/cua-windows/src/native-build.ts`): an explicitly
 * named host wins, then the SDK root `DOTNET_ROOT`, then PATH.
 */
function resolveDotnetHost(environment: NodeJS.ProcessEnv): string {
  const configured = environment.DSH_DESKTOP_DOTNET_PATH?.trim()
  if (configured !== undefined && configured !== '') return configured
  const root = environment.DOTNET_ROOT?.trim()
  if (root !== undefined && root !== '') {
    const host = join(root, process.platform === 'win32' ? 'dotnet.exe' : 'dotnet')
    if (existsSync(host)) return host
  }
  return 'dotnet'
}

/**
 * Probe the SDK the C# helper publishes with. A host whose PATH `dotnet` is an
 * older SDK fails minutes into the run with a C# language-version error, so the
 * installed SDK list is read before the sequence starts.
 */
async function probeDotnetSdk(environment: NodeJS.ProcessEnv): Promise<DesktopToolchainProbeFailure[]> {
  const host = resolveDotnetHost(environment)
  try {
    const listed = await run(host, ['--list-sdks'], { windowsHide: true, timeout: 30_000 })
    const majors = listed.stdout.split(/\r?\n/u)
      .map(line => /^(?<major>\d+)\./u.exec(line.trim())?.groups?.major)
      .filter((major): major is string => major !== undefined)
      .map(major => Number.parseInt(major, 10))
    if (majors.length === 0) {
      return [{ tool: 'dotnet', detail: `${host} reported no installed SDK; .NET ${REQUIRED_DOTNET_SDK_MAJOR} is required` }]
    }
    if (!majors.some(major => major >= REQUIRED_DOTNET_SDK_MAJOR)) {
      return [{ tool: 'dotnet', detail: `${host} has SDK ${majors.join(', ')}; the C# helper needs ${REQUIRED_DOTNET_SDK_MAJOR} or newer (name it with DSH_DESKTOP_DOTNET_PATH or DOTNET_ROOT)` }]
    }
    return []
  }
  catch (error) {
    return [{ tool: 'dotnet', detail: `the .NET ${REQUIRED_DOTNET_SDK_MAJOR} SDK must be installed: ${error instanceof Error ? error.message : String(error)}` }]
  }
}

async function probeWindowsInstallerToolchain(environment: NodeJS.ProcessEnv): Promise<DesktopToolchainProbeFailure[]> {
  const failures: DesktopToolchainProbeFailure[] = []
  failures.push(...await probeDotnetSdk(environment))
  // FORK DIVERGENCE: an explicitly named installation root is probed as-is; see
  // {@link DESKTOP_VS_INSTALLATION_PATH_ENV}. The installer preparation script
  // resolves the same variable, so both steps agree on which toolchain compiles.
  const configured = environment[DESKTOP_VS_INSTALLATION_PATH_ENV]?.trim()
  if (configured !== undefined && configured !== '') {
    const vcvars = join(configured, 'VC', 'Auxiliary', 'Build', 'vcvars32.bat')
    if (!existsSync(vcvars)) {
      failures.push({
        tool: 'vcvars32.bat',
        detail: `${vcvars} is missing; point ${DESKTOP_VS_INSTALLATION_PATH_ENV} at a Visual Studio installation root`,
      })
    }
    return failures
  }
  try {
    await run('pwsh', ['-NoProfile', '-NonInteractive', '-Command',
      '$ErrorActionPreference="Stop"; if ($PSVersionTable.PSVersion.Major -lt 7) { throw "PowerShell 7 or newer is required" }; Import-Module "$PSHOME/Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1" -ErrorAction Stop; Get-Command Get-AuthenticodeSignature -ErrorAction Stop | Out-Null'],
    { env: scrubWindowsSigningEnvironment(environment), windowsHide: true, timeout: 20_000 })
  }
  catch (error) {
    failures.push({ tool: 'pwsh', detail: `PowerShell 7 with Authenticode support must be available on PATH: ${error instanceof Error ? error.message : String(error)}` })
  }
  const programFiles = environment['ProgramFiles(x86)']
  const vswhere = programFiles === undefined
    ? undefined
    : join(programFiles, 'Microsoft Visual Studio/Installer/vswhere.exe')
  if (vswhere === undefined) {
    failures.push({ tool: 'vswhere', detail: 'ProgramFiles(x86) is not set, so Visual Studio cannot be located' })
  }
  else {
    try {
      const located = await run(vswhere, ['-latest', '-products', '*',
        '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath'],
      { windowsHide: true, timeout: 30_000 })
      if (located.stdout.trim() === '') {
        failures.push({ tool: 'vswhere', detail: 'Visual Studio C++ build tools are not installed, so the installer helper cannot compile' })
      }
    }
    catch (error) {
      failures.push({ tool: 'vswhere', detail: error instanceof Error ? error.message : String(error) })
    }
  }
  // NSIS needs the x86 helper even when the application is built with the ARM64 toolchain.
  if (process.platform === 'win32' && environment.DSH_DESKTOP_TARGET_ARCH !== undefined) {
    try {
      nativeBuildEnvironment(environment.DSH_DESKTOP_TARGET_ARCH, scrubWindowsSigningEnvironment(environment))
    } catch (error) {
      failures.push({ tool: 'MSVC', detail: error instanceof Error ? error.message : String(error) })
    }
  }
  return failures
}

/**
 * Probe every external tool one packaging run needs.
 * @param platform - Target platform; a Windows target already requires a Windows build host.
 * @param environment - Packaging environment used to locate Windows tooling.
 * @param options - Lane selection: `installerToolchain` probes the Visual
 *   Studio toolchain the NSIS installer helper compiles with. An unpacked
 *   `--dir` run never invokes that toolchain, so probing it there would fail
 *   the run for a tool the sequence never uses.
 * @returns Every probe that failed, empty when the host can run the packaging sequence.
 */
export async function probeDesktopToolchain(
  platform: 'darwin' | 'win32' | 'linux',
  environment: NodeJS.ProcessEnv = process.env,
  options: { installerToolchain?: boolean } = {},
): Promise<readonly DesktopToolchainProbeFailure[]> {
  const failures: DesktopToolchainProbeFailure[] = []
  const tar = await probeTar()
  if (tar !== undefined) failures.push({ tool: 'tar', detail: tar })
  if (platform === 'win32' && options.installerToolchain === true) {
    failures.push(...await probeWindowsInstallerToolchain(environment))
  }
  return failures
}

/**
 * Probe the toolchain and fail with every problem the host has.
 * @param platform - Target platform; a Windows target already requires a Windows build host.
 * @param environment - Packaging environment used to locate Windows tooling.
 * @param options - Lane selection; see {@link probeDesktopToolchain}.
 * @returns Resolves when every probe passes.
 */
export async function requireDesktopToolchain(
  platform: 'darwin' | 'win32' | 'linux',
  environment: NodeJS.ProcessEnv = process.env,
  options: { installerToolchain?: boolean } = {},
): Promise<void> {
  const failures = await probeDesktopToolchain(platform, environment, options)
  if (failures.length === 0) return
  throw new Error(`desktop package: the build host cannot run this packaging sequence:\n${
    failures.map(failure => `  ${failure.tool}: ${failure.detail}`).join('\n')}`)
}
