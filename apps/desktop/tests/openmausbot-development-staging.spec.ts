import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { prepareDevelopmentOpenMausBot } from '../scripts/prepare-development-openmausbot.ts'

/** Lane-owned runtime directory for one staging pass. */
function laneRuntime(): string {
  return mkdtempSync(join(tmpdir(), 'dsh-openmausbot-lane-'))
}

/**
 * Create one throwaway application checkout.
 * @param files - paths relative to the checkout root, each written as an empty file.
 * @param manifest - `package.json` content to write; omitted when the checkout has none.
 * @returns the absolute checkout root.
 */
function checkoutRoot(files: readonly string[], manifest?: unknown): string {
  const root = mkdtempSync(join(tmpdir(), 'dsh-openmausbot-checkout-'))
  if (manifest !== undefined) {
    mkdirSync(root, { recursive: true })
    writeFileSync(join(root, 'package.json'), JSON.stringify(manifest))
  }
  for (const file of files) {
    const path = join(root, file)
    mkdirSync(join(path, '..'), { recursive: true })
    writeFileSync(path, '')
  }
  return root
}

/** A checkout that has already run the application's own build. */
function builtCheckout(): string {
  return checkoutRoot(
    [join('dist', 'index.html'), join('dist-server', 'desktop-entry.mjs'), join('skills', 'mail.md')],
    { name: 'openmausbot', version: '0.1.193' },
  )
}

/** The environment one development staging pass sees, with its target pinned. */
function environment(checkout: string | undefined): NodeJS.ProcessEnv {
  return {
    DSH_DESKTOP_TARGET_PLATFORM: 'win32',
    DSH_DESKTOP_TARGET_ARCH: 'x64',
    ...checkout === undefined ? {} : { DSH_DESKTOP_OPENMAUSBOT_CHECKOUT: checkout },
  }
}

describe('prepareDevelopmentOpenMausBot', () => {
  it('stages the checkout build inside the lane runtime directory', () => {
    const runtimeRoot = laneRuntime()
    const sharedBuildRoot = mkdtempSync(join(tmpdir(), 'dsh-openmausbot-shared-target-'))
    const staged = prepareDevelopmentOpenMausBot({
      environment: { ...environment(builtCheckout()), DSH_DESKTOP_BUILD_ROOT: sharedBuildRoot },
      runtimeRoot,
    })
    expect(staged.notice).toBeUndefined()
    expect(staged.directory).toBe(join(runtimeRoot, 'openmausbot'))
    // A shared packaging build root must never receive a development lane's payload.
    expect(existsSync(join(sharedBuildRoot, 'targets'))).toBe(false)
    const directory = staged.directory as string
    expect(existsSync(join(directory, 'server', 'desktop-entry.mjs'))).toBe(true)
    expect(existsSync(join(directory, 'ui', 'index.html'))).toBe(true)
    expect(JSON.parse(readFileSync(join(directory, 'payload.json'), 'utf8'))).toMatchObject({ version: '0.1.193' })
  })

  it('replaces a payload a previous launch staged', () => {
    const runtimeRoot = laneRuntime()
    const first = prepareDevelopmentOpenMausBot({ environment: environment(builtCheckout()), runtimeRoot })
    const directory = first.directory as string
    writeFileSync(join(directory, 'stale-marker'), 'from an earlier build')
    const second = prepareDevelopmentOpenMausBot({ environment: environment(builtCheckout()), runtimeRoot })
    expect(second.directory).toBe(directory)
    expect(existsSync(join(directory, 'stale-marker'))).toBe(false)
  })

  it('removes the previous payload when the checkout can no longer be staged', () => {
    const runtimeRoot = laneRuntime()
    const staged = prepareDevelopmentOpenMausBot({ environment: environment(builtCheckout()), runtimeRoot })
    const directory = staged.directory as string
    // A checkout that was never built ships no server, so Bot mode must not open the
    // payload the previous launch left behind.
    const unbuilt = checkoutRoot([], { name: 'openmausbot', version: '0.1.193' })
    const absent = prepareDevelopmentOpenMausBot({ environment: environment(unbuilt), runtimeRoot })
    expect(absent.directory).toBeUndefined()
    expect(absent.notice).toMatch(/no built server or UI/u)
    expect(existsSync(directory)).toBe(false)
  })

  it('names the submodule command when the application checkout is missing', () => {
    const missing = join(mkdtempSync(join(tmpdir(), 'dsh-openmausbot-absent-')), 'nowhere')
    const staged = prepareDevelopmentOpenMausBot({ environment: environment(missing), runtimeRoot: laneRuntime() })
    expect(staged.directory).toBeUndefined()
    expect(staged.notice).toMatch(/git submodule update --init/u)
  })

  it('steps aside for an explicit override and for a launch that turned Bot mode off', () => {
    const override = prepareDevelopmentOpenMausBot({
      environment: { ...environment(builtCheckout()), DSH_DESKTOP_OPENMAUSBOT_RESOURCES: '/tmp/payload' },
      runtimeRoot: laneRuntime(),
    })
    // Staging a second copy the shell would never read is the outcome to avoid.
    expect(override.directory).toBeUndefined()
    expect(override.notice).toMatch(/DSH_DESKTOP_OPENMAUSBOT_RESOURCES/u)
    const off = prepareDevelopmentOpenMausBot({
      environment: { ...environment(builtCheckout()), DSH_DESKTOP_OPENMAUSBOT_BUILD: 'off' },
      runtimeRoot: laneRuntime(),
    })
    expect(off.directory).toBeUndefined()
    expect(off.notice).toMatch(/Bot mode off/u)
  })
})
