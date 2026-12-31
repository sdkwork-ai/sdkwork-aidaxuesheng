/**
 * The brand manifest is the single source of every identity two installed
 * applications must not share: home directory, product name, scheme, command,
 * updater cache, artifact spelling and the block of loopback ports.
 */

import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { describe, expect, it, onTestFinished } from 'vitest'
import {
  BRAND_DIRECTORY,
  BRAND_DISPLAY_LOCALES,
  BRAND_PORT_BLOCK,
  brandIdentityCollisions,
  brandManifestPath,
  brandPortCollisions,
  brandSetCollisions,
  EMBEDDED_SHIPPED_MANIFEST,
  parseBrandDisplayNames,
  parseBrandManifest,
  readBrandManifest,
  readBrands,
  resolveBrand,
  resolveBrandDisplayName,
  shippedBrand,
  validateBrandSet,
} from '../scripts/brand-manifest.mjs'

/** One minimal, valid manifest; individual tests override single fields. */
const ACME = Object.freeze({
  schemaVersion: 1,
  key: 'acme',
  displayName: 'Acme Harness',
  companyName: 'Acme',
  home: { dirName: '.acme' },
  desktop: {
    appId: 'com.acme.harness',
    releaseRepository: 'acme/harness-releases',
    productName: 'Acme Harness',
    executableName: 'acme',
    protocol: 'acme',
    commandName: 'acme',
    registryKey: 'Acme',
    updaterCacheDirName: 'acme-updater',
    artifactPrefix: 'Acme-Harness',
    webPort: 19500,
  },
})

/** @returns a fresh deep copy of {@link ACME}. */
function acme(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(ACME)) as Record<string, unknown>
}

/** @returns a temporary directory removed when the test finishes. */
function temporaryDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-brand-'))
  onTestFinished(() => { rmSync(directory, { recursive: true, force: true }) })
  return directory
}

it('ships the aidaxuesheng brand this application builds today', () => {
  const brand = shippedBrand()
  expect(brand.key).toBe('aidaxuesheng')
  expect(brand.desktop.releaseRepository).toBe('sdkwork-ai/sdkwork-aidaxuesheng')
  expect(brand.home).toEqual({ dirName: '.aidaxuesheng' })
  expect(brand.desktop).toEqual({
    appId: 'com.aidaxuesheng.app',
    releaseRepository: 'sdkwork-ai/sdkwork-aidaxuesheng',
    productName: 'aidaxuesheng',
    executableName: 'aidaxuesheng',
    protocol: 'aidaxuesheng',
    commandName: 'aidaxuesheng',
    registryKey: 'AiDaXueSheng',
    updaterCacheDirName: 'aidaxuesheng-updater',
    artifactPrefix: 'aidaxuesheng',
    webPort: 19400,
    // The shipped brand resolves its updates from the packaged `app-update.yml`
    // alone; a Deploy distribution declares both of these together.
    updateProductKey: undefined,
    updateConfigUrl: undefined,
    updateAllowedHosts: [],
  })
  expect(readBrandManifest(join(BRAND_DIRECTORY, 'aidaxuesheng.json'))).toEqual(brand)
  // The embedded fallback packaged shells use without a checkout must track the file.
  expect(parseBrandManifest(EMBEDDED_SHIPPED_MANIFEST, 'embedded')).toEqual(brand)
})

it('ships the OEM brands with disjoint installed identities and port blocks', () => {
  const brands = validateBrandSet(BRAND_DIRECTORY)
  expect(brands.map(brand => brand.key)).toEqual(['aidaxuesheng', 'birdcoder'])
  expect(brandSetCollisions(brands)).toEqual([])
  expect(brands.map(brand => brand.desktop.webPort)).toEqual([19400, 19387])
  for (const brand of brands) {
    const portBlock = Array.from({ length: BRAND_PORT_BLOCK }, (_, offset) => brand.desktop.webPort + offset)
    expect(portBlock).toHaveLength(BRAND_PORT_BLOCK)
  }
  const aidaxuesheng = readBrandManifest(join(BRAND_DIRECTORY, 'aidaxuesheng.json'))
  expect(aidaxuesheng).toMatchObject({
    key: 'aidaxuesheng',
    displayName: '爱大学生',
    home: { dirName: '.aidaxuesheng' },
    desktop: { appId: 'com.aidaxuesheng.app', protocol: 'aidaxuesheng', webPort: 19400 },
  })
})

it('rejects brands that share an installed identity or overlap port blocks', () => {
  const shipped = shippedBrand()
  const moved = (key: string, webPort: number, desktop: Record<string, unknown> = {}): typeof shipped => ({
    ...shipped,
    key,
    displayName: `Brand ${key}`,
    companyName: `Brand ${key}`,
    releaseRepository: `acme/${key}`,
    home: { dirName: `.${key}` },
    desktop: {
      ...shipped.desktop,
      appId: `com.acme.${key}`,
      productName: `Brand ${key}`,
      executableName: key,
      protocol: key,
      commandName: key,
      registryKey: `Brand${key}`,
      updaterCacheDirName: `${key}-updater`,
      artifactPrefix: `Brand-${key}`,
      webPort,
      ...desktop,
    },
  })
  expect(brandSetCollisions([moved('alpha', 20400), moved('beta', 20400 + BRAND_PORT_BLOCK)])).toEqual([])
  expect(brandPortCollisions([shipped, moved('overlap', shipped.desktop.webPort + 3)])).toHaveLength(1)
  expect(brandPortCollisions([shipped, moved('adjacent', shipped.desktop.webPort + BRAND_PORT_BLOCK)])).toEqual([])
  expect(brandIdentityCollisions([shipped, moved('distinct', 20500)])).toEqual([])
  const sameHome = { ...moved('distinct', 20500), home: { dirName: shipped.home.dirName } }
  expect(brandIdentityCollisions([shipped, sameHome])[0]).toContain('home.dirName')
  const sameProtocol = moved('same-protocol', 20500, { protocol: shipped.desktop.protocol })
  expect(brandIdentityCollisions([shipped, sameProtocol])[0]).toContain('desktop.protocol')
  const sameRepository = { ...moved('same-repo', 20500), releaseRepository: shipped.releaseRepository ?? 'acme/same-repo' }
  expect(brandIdentityCollisions([shipped, sameRepository])[0]).toContain('releaseRepository')
})

it('keeps the shipped brand readable without a checkout brands directory', async () => {
  const root = temporaryDirectory()
  const scripts = join(root, 'apps', 'desktop', 'scripts')
  mkdirSync(scripts, { recursive: true })
  const copy = join(scripts, 'brand-manifest.mjs')
  copyFileSync(fileURLToPath(new URL('../scripts/brand-manifest.mjs', import.meta.url)), copy)
  // Nothing exists at `<root>/brands/`, matching an installed application.
  const isolated = await import(pathToFileURL(copy).href) as typeof import('../scripts/brand-manifest.mjs')
  expect(isolated.shippedBrand().key).toBe('aidaxuesheng')
  expect(isolated.shippedBrand().desktop).toEqual(shippedBrand().desktop)
})

it('writes the selected manifest where legacy packaged shells look for it', async () => {
  const { writeLegacyBrandManifest } = await import('../scripts/electron-builder-config.mjs')
  const root = temporaryDirectory()
  const resources = join(root, 'resources')
  mkdirSync(resources)
  const manifest = join(root, 'acme.json')
  writeFileSync(manifest, JSON.stringify(ACME))
  writeLegacyBrandManifest(resources, manifest, 'acme')
  const expected = JSON.stringify(ACME)
  // Old shells default to the aidaxuesheng key; an OEM build also gets its own key file.
  expect(readFileSync(join(root, 'brands', 'aidaxuesheng.json'), 'utf8')).toBe(expected)
  expect(readFileSync(join(root, 'brands', 'acme.json'), 'utf8')).toBe(expected)
})

it('gives every shipped brand its own port block', () => {
  const brands = readBrands(BRAND_DIRECTORY)
  expect(brands.map(brand => brand.key)).toEqual(['aidaxuesheng', 'birdcoder'])
  expect(brandPortCollisions(brands)).toEqual([])
  const shipped = shippedBrand()
  const moved = (webPort: number): typeof shipped => ({ ...shipped, key: 'moved', desktop: { ...shipped.desktop, webPort } })
  // A block is nine ports wide: a brand three ports away overlaps it, one nine away does not.
  expect(brandPortCollisions([shipped, moved(shipped.desktop.webPort + 3)])).toHaveLength(1)
  expect(brandPortCollisions([shipped, moved(shipped.desktop.webPort + 9)])).toEqual([])
})

it('accepts a second brand with its own home and desktop identity', () => {
  const brand = parseBrandManifest(acme(), 'acme.json')
  expect(brand.home.dirName).toBe('.acme')
  expect(brand.desktop.productName).toBe('Acme Harness')
  expect(Object.isFrozen(brand)).toBe(true)
  expect(Object.isFrozen(brand.home)).toBe(true)
})

it('selects one manifest by key, by explicit path, and by default', () => {
  const directory = temporaryDirectory()
  writeFileSync(join(directory, 'acme.json'), JSON.stringify(ACME))
  const explicit = join(directory, 'acme.json')

  expect(resolveBrand({ DSH_BRAND: 'acme' }, directory).key).toBe('acme')
  expect(resolveBrand({ DSH_BRAND_CONFIG: explicit }).key).toBe('acme')
  expect(resolveBrand({}).key).toBe('aidaxuesheng')
  expect(brandManifestPath({}, directory)).toBe(join(directory, 'aidaxuesheng.json'))
  // A blank selection is the shipped brand, never the working directory.
  expect(resolveBrand({ DSH_BRAND: '  ' }).key).toBe('aidaxuesheng')
})

it('rejects an identity that belongs to the upstream application', () => {
  const cases: Array<[string, (manifest: Record<string, unknown>) => void]> = [
    ['home.dirName', (manifest) => { (manifest.home as Record<string, unknown>).dirName = '.dsh' }],
    ['desktop.productName', (manifest) => { (manifest.desktop as Record<string, unknown>).productName = 'DeepSeek Harness' }],
    ['desktop.protocol', (manifest) => { (manifest.desktop as Record<string, unknown>).protocol = 'dsh' }],
    ['desktop.commandName', (manifest) => { (manifest.desktop as Record<string, unknown>).commandName = 'dsh' }],
    ['desktop.appId', (manifest) => { (manifest.desktop as Record<string, unknown>).appId = 'com.deepseek.harness' }],
    ['desktop.releaseRepository', (manifest) => { (manifest.desktop as Record<string, unknown>).releaseRepository = 'deepseek-ai/deepseek-harness' }],
  ]
  for (const [field, corrupt] of cases) {
    const manifest = acme()
    corrupt(manifest)
    expect(() => parseBrandManifest(manifest), field).toThrow(new RegExp(field.replace('.', '\\.'), 'u'))
  }
})

it('rejects malformed fields instead of falling back', () => {
  const bad: Array<[string, (manifest: Record<string, unknown>) => void]> = [
    ['schemaVersion', (manifest) => { manifest.schemaVersion = 2 }],
    ['key', (manifest) => { manifest.key = 'Acme' }],
    ['home.dirName', (manifest) => { (manifest.home as Record<string, unknown>).dirName = 'acme' }],
    ['home.dirName', (manifest) => { (manifest.home as Record<string, unknown>).dirName = '.ACME' }],
    ['desktop.appId', (manifest) => { (manifest.desktop as Record<string, unknown>).appId = 'acme' }],
    ['desktop.releaseRepository', (manifest) => { (manifest.desktop as Record<string, unknown>).releaseRepository = 'acme' }],
    ['desktop.releaseRepository', (manifest) => { delete (manifest.desktop as Record<string, unknown>).releaseRepository }],
    ['desktop.protocol', (manifest) => { (manifest.desktop as Record<string, unknown>).protocol = 'Acme Scheme' }],
    ['desktop.productName', (manifest) => { (manifest.desktop as Record<string, unknown>).productName = 'Acme/Harness' }],
    ['desktop.webPort', (manifest) => { (manifest.desktop as Record<string, unknown>).webPort = '19390' }],
    ['desktop.webPort', (manifest) => { (manifest.desktop as Record<string, unknown>).webPort = 80 }],
    ['desktop.webPort', (manifest) => { (manifest.desktop as Record<string, unknown>).webPort = 65_528 }],
    ['desktop.webPort', (manifest) => { delete (manifest.desktop as Record<string, unknown>).webPort }],
    ['displayName', (manifest) => { manifest.displayName = 'Acme\u0000' }],
    ['desktop', (manifest) => { delete manifest.desktop }],
  ]
  for (const [field, corrupt] of bad) {
    const manifest = acme()
    corrupt(manifest)
    expect(() => parseBrandManifest(manifest), field).toThrow(/brand:/u)
  }
})

it('ignores a home key the schema no longer reads', () => {
  const manifest = acme()
  const home = manifest.home as Record<string, unknown>
  home.adoptLegacyDshHome = true
  expect(parseBrandManifest(manifest).home).toEqual({ dirName: '.acme' })
})

it('packages a second brand with its own identity and ships its manifest', async () => {
  const directory = temporaryDirectory()
  const manifest = join(directory, 'acme.json')
  writeFileSync(manifest, JSON.stringify(ACME))
  const { createElectronBuilderConfig } = await import('../scripts/electron-builder-config.mjs')
  const config = createElectronBuilderConfig({
    DSH_BRAND_CONFIG: manifest,
    DSH_DESKTOP_APP_ID: 'com.acme.harness',
    DSH_DESKTOP_UNSIGNED: '1',
    DSH_DESKTOP_MANDATORY_UPDATE_TEST_ORIGIN: 'https://policy.example.com',
    DSH_DESKTOP_MANDATORY_UPDATE_CONFIG: JSON.stringify({ allowedAuthOrigins: ['https://login.example.com'] }),
  }, 'win32', 'x64')

  expect(config.productName).toBe('Acme Harness')
  expect(config.executableName).toBe('acme')
  expect(config.protocols).toEqual([{ name: 'Acme Harness', schemes: ['acme', 'com.acme.harness'] }])
  expect(config.artifactName).toContain('Acme-Harness-')
  // Electron names the application after the packaged manifest, which electron-builder fills from extraMetadata.
  expect(config.extraMetadata.productName).toBe('Acme Harness')
  expect(config.extraMetadata.dshDesktopAppId).toBe('com.acme.harness')
  // The shell reads this file at start to resolve its brand home.
  expect(config.extraResources).toContainEqual({ from: manifest, to: 'brand.json' })
})

describe('localized installed application name', () => {
  it('ships a complete, per-locale name map without touching the identity that owns userData', () => {
    const brand = shippedBrand()
    expect(brand.displayName).toBe('AI学伴')
    expect(brand.displayNames.default).toBe('AI学伴')
    for (const locale of BRAND_DISPLAY_LOCALES) {
      expect(brand.displayNames[locale]).toBe(locale === 'en' ? 'AIXueban' : 'AI学伴')
    }
    // The visible name and the ASCII Electron identity must stay separate:
    // productName is app.name, which derives userData, logs and the single-instance lock.
    expect(brand.desktop.productName).toBe('aidaxuesheng')
    expect(new Set(Object.values(brand.displayNames)).has(brand.desktop.productName)).toBe(false)
  })

  it('resolves OS, Electron and installer locale tags to the same name', () => {
    const brand = shippedBrand()
    for (const tag of ['zh-CN', 'zh', 'zh_CN', 'zh-Hans', 'en-US', 'en_US', 'ja_JP', 'pt-BR', 'fr_FR', 'xx-XX', undefined]) {
      const expected = tag === 'en-US' || tag === 'en_US' ? 'AIXueban' : 'AI学伴'
      expect(resolveBrandDisplayName(brand, tag)).toBe(expected)
    }
    expect(resolveBrandDisplayName(brand.displayNames, 'ja')).toBe('AI学伴')
  })

  it('fills omitted locales from default and rejects malformed name maps', () => {
    expect(parseBrandDisplayNames(undefined, 'AI学伴')).toEqual(
      Object.fromEntries([['default', 'AI学伴'], ...BRAND_DISPLAY_LOCALES.map(locale => [locale, 'AI学伴'])]),
    )
    expect(parseBrandDisplayNames({ en: 'Xueban AI' }, 'AI学伴').en).toBe('Xueban AI')
    expect(parseBrandDisplayNames({ en: 'Xueban AI' }, 'AI学伴')['zh-CN']).toBe('AI学伴')
    expect(() => parseBrandDisplayNames({ 'zh_CN': 'AI学伴' }, 'AI学伴')).toThrow(/not a shipped locale/u)
    expect(() => parseBrandDisplayNames({ en: '' }, 'AI学伴')).toThrow(/must not be empty/u)
    expect(() => parseBrandDisplayNames([], 'AI学伴')).toThrow(/must be a JSON object/u)
    const manifest = acme()
    manifest.displayNames = { en: 'Acme EN' }
    expect(parseBrandManifest(manifest).displayNames['zh-CN']).toBe('Acme Harness')
  })

  it('keeps a brand without displayNames on its single display name', () => {
    const other = resolveBrand({ DSH_BRAND: 'birdcoder' })
    expect(resolveBrandDisplayName(other, 'zh-CN')).toBe('BirdCoder')
    expect(Object.keys(other.displayNames)).toHaveLength(BRAND_DISPLAY_LOCALES.length + 1)
  })
})
