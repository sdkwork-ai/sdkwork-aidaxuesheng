/**
 * Verify the OEM brand contract that upstream merges must not drop.
 *
 * An upstream merge replaces the files this fork evolved; it must never replace
 * the OEM identity those files carry. This gate reads the files that own the
 * shipped brand and fails with the exact surface that stopped matching, so a
 * merge that reverts a brand value, an artifact-name derivation, the IAM
 * callback scheme, the Harness home rule or the OEM-owned copy fails here
 * instead of shipping a shell that collides with the other brand.
 *
 * The inventory and the merge rules live in `brands/README.md`
 * ("OEM-owned surfaces"). Re-run this gate after every upstream merge.
 *
 * @module verify-oem-identity
 */

import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyBrandHome } from '../apps/desktop/src/brand.ts'
import { brandPortCollisions, readBrands, type DesktopBrand } from '../apps/desktop/scripts/brand-manifest.mjs'

/** Brand key the repository ships when nothing selects another manifest. */
const SHIPPED_KEY = 'aidaxuesheng'

/** Second brand the repository can still package; it must share no installed identity. */
const OTHER_KEY = 'birdcoder'

/**
 * Registrable base domain the shipped brand answers on.
 *
 * The root domain is the product site, and every service role is a derived host
 * of it (`api[-tier]`, `platform[-tier]`, `docs`, `cdn`). Upstream's base is
 * another product's, so a merge that restores `birdcoder.com`, `sdkwork.com` or
 * a sibling brand's API host on a shipped surface is the defect this gate names.
 */
const SHIPPED_DOMAIN = 'aidaxuesheng.com'

/**
 * The store-facing app manifest of this product and of every surface it
 * publishes.
 *
 * Each one is a store entry a person can see and open, so every one must carry
 * the brand's display copy and a launch URL on the brand's domain. A partial
 * rebrand is exactly how three of them stayed on the predecessor product.
 */
const APP_MANIFESTS = [
  'agent.app.config.json',
  'apps/desktop/agent.app.config.json',
  'apps/sdkwork-birdcoder2-flutter-mobile/agent.app.config.json',
  'apps/sdkwork-birdcoder2-h5/agent.app.config.json',
  'apps/sdkwork-birdcoder2-mini-program/agent.app.config.json',
  'apps/sdkwork-birdcoder2-pad/agent.app.config.json',
  'apps/sdkwork-birdcoder2-pc/agent.app.config.json',
  'apps/web/agent.app.config.json',
] as const

/** Every identity value the shipped manifest owns. */
const SHIPPED_IDENTITY = Object.freeze({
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
})

/** Harness home the shipped brand owns outright. */
const SHIPPED_HOME = Object.freeze({ dirName: '.aidaxuesheng' })

/** Identity values two installed brands must never share. */
const SHARED_IDENTITY = ['appId', 'releaseRepository', 'productName', 'executableName', 'protocol', 'commandName', 'registryKey', 'updaterCacheDirName', 'artifactPrefix', 'webPort'] as const

/** Packaging and publication modules that must derive names from the selected brand. */
const BRAND_DERIVED = [
  'apps/desktop/scripts/electron-builder-config.mjs',
  'apps/desktop/scripts/package-target.ts',
  'apps/desktop/scripts/package-macos.ts',
  'apps/desktop/scripts/prepare-cli.ts',
  'apps/desktop/scripts/smoke-packaged-runtime.ts',
  'apps/desktop/scripts/desktop-upload-plan.ts',
  'apps/desktop/scripts/desktop-build-version-discovery.ts',
  'apps/desktop/scripts/retain-desktop-ci.ts',
  'scripts/release/assemble-github-release.ts',
  'scripts/release/container-artifacts.ts',
  'scripts/release/brand-artifact-prefix.mjs',
] as const

/** Files that name a container release asset; the names come from one brand-derived owner. */
const CONTAINER_RELEASE_SURFACES = [
  'scripts/release/container-artifacts.ts',
  'scripts/release/brand-artifact-prefix.mjs',
  'scripts/release/pack-container.ts',
  'scripts/release/assemble-github-release.ts',
  'scripts/release/verify-container.ts',
  '.github/workflows/container-release.yml',
  'INSTALL.md',
  'INSTALL.zh.md',
  'docs/user/guide/deployment.md',
  'docs/user/guide/deployment.zh.md',
] as const

/** A container release file named after an application other than the selected brand. */
const FOREIGN_CONTAINER_STEM = /(?:birdcoder|dsh)-container[-.]/u

/**
 * Packaging inputs the installed application identity must never come from.
 *
 * electron-builder hashes `desktop.appId` into the NSIS GUID, and that GUID keys
 * the `InstallLocation` the next installer reads, so a lane or template that
 * pins an identifier instead of reading the selected brand installs one product
 * over another. These files therefore may not assign `DSH_DESKTOP_APP_ID` at
 * all; `apps/desktop/scripts/brand-application-id.mjs` supplies the brand value
 * and refuses a value naming another shipped product.
 */
const PACKAGING_IDENTITY_SURFACES = [
  '.github/workflows/desktop-package-target.yml',
  'apps/desktop/packaging/windows.env.example',
  'apps/desktop/packaging/macos.env.example',
] as const

/** A packaging input that pins the installed application identifier instead of reading the brand. */
const PINNED_APP_ID = /^\s*(?:export\s+)?DSH_DESKTOP_APP_ID\s*[:=]/mu

/** A release repository spelled into the builder instead of coming from the brand manifest. */
const FOREIGN_RELEASE_REPOSITORY = /sdkwork-(?:birdcoder|aidaxuesheng)\b/u

/** Installer language resources; the product name is a `{brand}` placeholder in every file. */
const INSTALLER_LOCALES = ['en_US', 'zh_CN', 'ja_JP', 'es_ES', 'fr_FR', 'de_DE', 'ru_RU', 'pt_BR'] as const

/** Shipped guides that must send users to this brand's releases, never another product's. */
const SHIPPED_GUIDES = [
  'README.md',
  'INSTALL.md',
  'docs/user/guide/desktop.md',
  'apps/desktop/packaging/README.md',
] as const

/** A GitHub repository URL naming the predecessor product inside a shipped guide. */
const FOREIGN_RELEASE_URL = /github\.com\/[A-Za-z0-9-]+\/(?!sdkwork-aidaxuesheng\b)[A-Za-z0-9._-]*birdcoder[A-Za-z0-9._-]*/u

/**
 * The application code this repository ships, declared once and consumed by
 * every config surface (Section 8 of the OEM standard).
 *
 * The application code is the technical namespace of the deployed application;
 * the product brand (install identity, display, releases, home, ports) is a
 * separate layer owned by `brands/<key>.json`. One application, one spelling:
 * a surface that still says `sdkwork-birdcoder` names a product that does not
 * exist and splits the same application across two identities.
 */
const APPLICATION_IDENTITY = 'sdkwork-birdcoder2'

/** Application code without the vendor prefix. */
const APPLICATION_CODE = 'birdcoder2'

/** Surfaces that must agree on {@link APPLICATION_IDENTITY}. */
const APPLICATION_IDENTITY_SURFACES = [
  'agent.workflow.json',
  'agent.app.config.json',
  'apps/desktop/agent.app.config.json',
  'apps/sdkwork-birdcoder2-flutter-mobile/agent.app.config.json',
  'apps/sdkwork-birdcoder2-h5/agent.app.config.json',
  'apps/sdkwork-birdcoder2-mini-program/agent.app.config.json',
  'apps/sdkwork-birdcoder2-pad/agent.app.config.json',
  'apps/sdkwork-birdcoder2-pc/agent.app.config.json',
  'apps/web/agent.app.config.json',
  'specs/topology.spec.json',
  'specs/component.spec.json',
  'etc/sdkwork.deployment.config.json',
  'etc/client-env.materialization.json',
  'deployments/kubernetes/values.yaml',
  'deployments/kubernetes/Chart.yaml',
  'bin/lib/module.sh',
  'packages/client/ui-sdkwork-env/src/env-settings.ts',
] as const

/** A spelling of the application slug that drops the code suffix. */
const LEGACY_APPLICATION_SLUG = /sdkwork-birdcoder(?!2)/u

/** Surfaces whose content the OEM contract depends on; the spec copies exactly these. */
export const OEM_OWNED_FILES = [
  `brands/${SHIPPED_KEY}.json`,
  `brands/${OTHER_KEY}.json`,
  'brands/aidaxuesheng.oem.json',
  'apps/desktop/package.json',
  'apps/desktop/scripts/brand-manifest.mjs',
  'apps/desktop/scripts/brand-application-id.mjs',
  'apps/desktop/scripts/brand-release-repository.mjs',
  '.github/workflows/desktop-package-target.yml',
  'apps/desktop/packaging/windows.env.example',
  'apps/desktop/packaging/macos.env.example',
  'agent.workflow.json',
  'agent.app.config.json',
  'apps/desktop/agent.app.config.json',
  'apps/sdkwork-birdcoder2-flutter-mobile/agent.app.config.json',
  'apps/sdkwork-birdcoder2-h5/agent.app.config.json',
  'apps/sdkwork-birdcoder2-mini-program/agent.app.config.json',
  'apps/sdkwork-birdcoder2-pad/agent.app.config.json',
  'apps/sdkwork-birdcoder2-pc/agent.app.config.json',
  'apps/web/agent.app.config.json',
  `brands/${OTHER_KEY}.oem.json`,
  'packages/client/web/src/boot-brand.ts',
  'apps/desktop/scripts/generate-installer-brand.mjs',
  'apps/desktop/src/locale.ts',
  'apps/desktop/tests/expected/welcome/en.expected.txt',
  'apps/desktop/tests/expected/fatal-dialog-en.txt',
  'apps/desktop-host/src/web-port.ts',
  'packages/client/locale/src/client/index.ts',
  'packages/client/ui-sdkwork-about/src/client/locales.ts',
  'packages/client/ui-sdkwork-about/src/client/installation-facts.ts',
  'packages/client/ui-sdkwork-about/src/client/AboutContent.tsx',
  'packages/client/ui-sdkwork-deploy/src/client/deployConversation.ts',
  'packages/client/ui-sdkwork-knowledge/src/client/knowledgeConversation.ts',
  'packages/client/ui-sdkwork-message-center/src/client/locales.ts',
  'packages/client/ui-sdkwork-apikey/src/client/consoleApiKeysMessages.ts',
  'packages/client/ui-sdkwork-skills/src/index.ts',
  'packages/client/ui-sdkwork-import-to/src/client/ccSwitch/builders/claude.ts',
  'packages/llm/llm-pi-ai/src/relay.ts',
  'website/.vitepress/config.ts',
  'apps/desktop/installer/installer-product-name.h',
  'packages/client/ui-sdkwork-about/README.md',
  'packages/client/ui-sdkwork-about/README.zh.md',
  'apps/web/scripts/build-brand.ts',
  'apps/web/vite.config.ts',
  'apps/desktop/src/openmausbot/profile.ts',
  'crates/sdkwork-birdcoder2-installation-service/src/model.rs',
  'specs/topology.spec.json',
  'specs/component.spec.json',
  'etc/sdkwork.deployment.config.json',
  'etc/client-env.materialization.json',
  'etc/brand-domains.json',
  'etc/oem/oem.catalog.json',
  'etc/oem/birdcoder/oem.json',
  'etc/topology/cloud.production.env',
  'etc/topology/cloud.development.env',
  'etc/topology/cloud.test.env',
  'etc/topology/cloud.staging.env',
  'etc/topology/cloud.demo.env',
  'etc/topology/standalone.production.env',
  'etc/topology/standalone.development.env',
  'etc/topology/standalone.test.env',
  'etc/topology/standalone.staging.env',
  'etc/topology/standalone.demo.env',
  'apps/desktop/.env.standalone.production',
  'apps/desktop/.env.standalone.development',
  'apps/web/.env.cloud.production',
  'apps/web/.env.cloud.development',
  'deployments/kubernetes/values.yaml',
  'deployments/kubernetes/Chart.yaml',
  'bin/lib/module.sh',
  'packages/client/ui-sdkwork-env/src/env-settings.ts',
  ...INSTALLER_LOCALES.map(locale => `apps/desktop/installer/locales/${locale}.json`),
  'apps/desktop/scripts/dev.ts',
  'apps/desktop/scripts/development-identity.ts',
  'apps/desktop/scripts/electron-builder-config.mjs',
  'apps/desktop/cli/aidaxuesheng',
  'apps/desktop/cli/aidaxuesheng.cmd',
  'apps/desktop/src/main.ts',
  'apps/desktop/src/app-icon.ts',
  'apps/desktop/src/welcome-window.ts',
  'apps/desktop/src/locale.ts',
  'apps/desktop/installer/uninstall.nsh',
  'apps/desktop/build/icon.png',
  'apps/desktop/build/icon.ico',
  'apps/desktop/build/icon.icns',
  'apps/desktop/resources/icon.png',
  'apps/desktop/resources/icon-windows.png',
  'apps/desktop/resources/icon-macos.png',
  'apps/desktop/resources/tray-windows.ico',
  'apps/desktop/renderer/assets/welcome-bird.png',
  'apps/desktop/renderer/assets/welcome-bird-2x.png',
  'packages/host/sdkwork-oem/src/config.ts',
  'packages/client/ui-primitives/src/client/oem-brand.ts',
  'packages/client/ui-sdkwork-app-modes/src/client/index.ts',
  'packages/client/ui-sdkwork-skills/src/client/index.ts',
  'packages/client/ui-sdkwork-sidebar/src/client/layout.ts',
  'packages/client/ui-conversation/src/client/locales.ts',
  'AGENTS.md',
  'brands/README.md',
  'FORK_SYNC.md',
  'INSTALL.md',
  'INSTALL.zh.md',
  'docs/user/guide/deployment.md',
  'docs/user/guide/deployment.zh.md',
  '.github/workflows/container-release.yml',
  'scripts/release/pack-container.ts',
  'scripts/release/verify-container.ts',
  ...BRAND_DERIVED,
] as const

/** One OEM surface a merge must preserve. */
export interface OemIdentityReport {
  /** Every surface that no longer matches the contract, in file order. */
  readonly failures: string[]
  /** Files read for this report. */
  readonly checked: number
}

/**
 * Read one required file.
 * @param root - Repository root.
 * @param path - Repository-relative path.
 * @returns File contents, or the empty string when the file is missing.
 */
function read(root: string, path: string): string {
  const file = join(root, path)
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

/**
 * Parse one brand manifest.
 * @param root - Repository root.
 * @param key - Brand key naming `brands/<key>.json`.
 * @param failures - Receives the failure message when the file is missing or malformed.
 * @returns The parsed manifest, or undefined.
 */
function manifest(root: string, key: string, failures: string[]): DesktopBrand | undefined {
  const path = `brands/${key}.json`
  const text = read(root, path)
  if (text === '') {
    failures.push(`oem identity: ${path} is missing; the fork's shipped brand manifest must survive the merge`)
    return undefined
  }
  try {
    return JSON.parse(text) as DesktopBrand
  } catch {
    failures.push(`oem identity: ${path} is not valid JSON`)
    return undefined
  }
}

/**
 * Compare the shipped manifest with the identity the packaging lanes depend on.
 * @param brand - Parsed shipped manifest.
 * @param failures - Receives every mismatch.
 */
function checkShipped(brand: DesktopBrand | undefined, failures: string[]): void {
  if (brand === undefined) return
  if (brand.key !== SHIPPED_KEY) failures.push(`oem identity: brands/${SHIPPED_KEY}.json declares key ${JSON.stringify(brand.key)}`)
  if (brand.home.dirName !== SHIPPED_HOME.dirName) {
    failures.push(`oem identity: home.dirName is ${JSON.stringify(brand.home.dirName)}; the shipped brand owns ${JSON.stringify(SHIPPED_HOME.dirName)} and must never share another product's home`)
  }
  for (const [field, expected] of Object.entries(SHIPPED_IDENTITY)) {
    const actual = (brand.desktop as unknown as Record<string, unknown>)[field]
    if (actual !== expected) {
      failures.push(`oem identity: desktop.${field} is ${JSON.stringify(actual ?? null)}; expected ${JSON.stringify(expected)}. `
        + 'An upstream merge replaced the shipped brand manifest; restore the OEM identity from brands/README.md ("OEM-owned surfaces")')
    }
  }
}

/**
 * Compare the second brand with the shipped one.
 * @param shipped - Parsed shipped manifest.
 * @param other - Parsed second manifest.
 * @param failures - Receives every collision.
 */
function checkSecondBrand(shipped: DesktopBrand | undefined, other: DesktopBrand | undefined, failures: string[]): void {
  if (shipped === undefined || other === undefined) return
  if (other.key !== OTHER_KEY) failures.push(`oem identity: brands/${OTHER_KEY}.json declares key ${JSON.stringify(other.key)}`)
  if (other.home.dirName === shipped.home.dirName) {
    failures.push(`oem identity: brands/${OTHER_KEY}.json and the shipped brand share home.dirName ${JSON.stringify(other.home.dirName)}; two installed brands would read one Harness home`)
  }
  for (const field of SHARED_IDENTITY) {
    const a = (shipped.desktop as unknown as Record<string, unknown>)[field]
    const b = (other.desktop as unknown as Record<string, unknown>)[field]
    if (a === b) failures.push(`oem identity: desktop.${field} is ${JSON.stringify(a)} in both brands; two installed brands must not share it`)
  }
}

/**
 * Check that the packaging lanes derive identity from the selected brand.
 * @param root - Repository root.
 * @param failures - Receives every module that lost its brand derivation.
 */
function checkDerivation(root: string, failures: string[]): void {
  for (const path of BRAND_DERIVED) {
    if (!read(root, path).includes('resolveBrand')) {
      failures.push(`oem identity: ${path} no longer derives names from the selected brand (no resolveBrand); `
        + 'an upstream merge reverted it and the packaged name would stop carrying the OEM identity')
    }
  }
  const builder = read(root, 'apps/desktop/scripts/electron-builder-config.mjs')
  for (const token of ['productName: brand.desktop.productName', 'executableName: brand.desktop.executableName',
    'artifactName: `${brand.desktop.artifactPrefix}-', "{ from: brandManifest, to: 'brand.json' }"]) {
    if (!builder.includes(token)) failures.push(`oem identity: electron-builder-config.mjs no longer carries ${JSON.stringify(token)}`)
  }
  const manifestModule = read(root, 'apps/desktop/scripts/brand-manifest.mjs')
  if (!manifestModule.includes(`export const DEFAULT_BRAND_KEY = '${SHIPPED_KEY}'`)) {
    failures.push(`oem identity: brand-manifest.mjs no longer ships ${SHIPPED_KEY} as DEFAULT_BRAND_KEY`)
  }
}

/**
 * Check every container release asset name derives from the selected brand.
 *
 * The container bundle was the last release family named after another
 * application: the packer, the assembler, the workflow, the install guides and
 * the container gate each spelled the stem separately, so one OEM rename left
 * six published files behind. A literal foreign stem in any of them, or a lane
 * that stopped reading the brand manifest, is the defect this catches.
 * @param root - Repository root.
 * @param failures - Receives every lane that would publish a foreign-named asset.
 */
function checkContainerArtifacts(root: string, failures: string[]): void {
  const contract = 'brands/README.md ("OEM-owned surfaces")'
  for (const path of CONTAINER_RELEASE_SURFACES) {
    const text = read(root, path)
    if (text === '') {
      failures.push(`oem identity: ${path} is missing; every container release asset name is part of the OEM release contract (${contract})`)
      continue
    }
    if (FOREIGN_CONTAINER_STEM.test(text)) {
      failures.push(`oem identity: ${path} names a container release file with a hardcoded upstream stem; `
        + `every container asset must start with the selected brand's desktop.artifactPrefix (${contract})`)
    }
  }
  if (!read(root, 'scripts/release/container-artifacts.ts').includes('resolveBrand().desktop.artifactPrefix')) {
    failures.push('oem identity: scripts/release/container-artifacts.ts no longer takes the stem from resolveBrand().desktop.artifactPrefix; '
      + 'an OEM build would publish files named after another product')
  }
  for (const token of ['containerBundleDirectory(', 'containerBundleArchive(']) {
    if (!read(root, 'scripts/release/pack-container.ts').includes(token)) {
      failures.push(`oem identity: scripts/release/pack-container.ts no longer names its output through ${JSON.stringify(token)}; `
        + 'the packaged bundle would stop carrying the brand prefix')
    }
  }
  for (const token of ['containerReleaseAssets(', 'containerReleaseArtifacts(']) {
    if (!read(root, 'scripts/release/assemble-github-release.ts').includes(token)) {
      failures.push(`oem identity: scripts/release/assemble-github-release.ts no longer requires the brand-derived container names (${JSON.stringify(token)}); `
        + 'the release would accept assets named for another product')
    }
  }
  const workflow = read(root, '.github/workflows/container-release.yml')
  if (!workflow.includes('scripts/release/brand-artifact-prefix.mjs') || !workflow.includes('${ARTIFACT_PREFIX}-container-')) {
    failures.push('oem identity: .github/workflows/container-release.yml no longer resolves and applies the brand artifact prefix; '
      + 'its uploaded Actions artifacts would not match the packaged file names')
  }
  const shippedStem = `${SHIPPED_IDENTITY.artifactPrefix}-container-`
  if (!read(root, 'docs/user/guide/deployment.md').includes(shippedStem)) {
    failures.push(`oem identity: docs/user/guide/deployment.md no longer names the shipped brand's container assets (${JSON.stringify(shippedStem)}); `
      + 'the download instructions would name files the release does not publish')
  }
}

/**
 * Read one nested field from parsed JSON without trusting the document's shape.
 * @param root - Parsed JSON object.
 * @param section - Top-level section name.
 * @param key - Field inside the section.
 * @returns The raw value, or undefined when either level is not an object.
 */
function nestedJsonField(root: Record<string, unknown>, section: string, key: string): unknown {
  const value = root[section]
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
  return (value as Record<string, unknown>)[key]
}

/**
 * Check the application code is declared once and spelled once.
 *
 * The brand and the application are two layers. The brand manifest owns the
 * installed identity; every other config surface names the application code.
 * A second spelling of the application slug is what made one product appear as
 * two different applications across the store, IAM, deployment, and workflow.
 * @param root - Repository root.
 * @param failures - Receives every surface that disagrees with the declaration.
 */
function checkApplicationIdentity(root: string, failures: string[]): void {
  const contract = 'sdkwork-specs/OEM_BRANDING_SPEC.md §8'
  for (const path of APPLICATION_IDENTITY_SURFACES) {
    const text = read(root, path)
    if (text === '') {
      failures.push(`oem identity: ${path} is missing; every application identity surface agrees on ${APPLICATION_IDENTITY} (${contract})`)
      continue
    }
    if (LEGACY_APPLICATION_SLUG.test(text)) {
      failures.push(`oem identity: ${path} spells the application as "sdkwork-birdcoder"; the declared application code is ${APPLICATION_IDENTITY}, `
        + `and a second spelling splits one application across two identities (${contract})`)
    }
  }
  const expectations: Array<[string, string]> = [
    ['agent.workflow.json', `"id": "${APPLICATION_IDENTITY}"`],
    ['agent.app.config.json', `"key": "${APPLICATION_IDENTITY}"`],
    ['agent.app.config.json', `"containerImage": "registry.sdkwork.com/apps/${APPLICATION_IDENTITY}"`],
    ['agent.app.config.json', `"appId": "${APPLICATION_IDENTITY}"`],
    ['specs/topology.spec.json', `"appId": "${APPLICATION_IDENTITY}"`],
    ['specs/topology.spec.json', `"applicationCode": "${APPLICATION_CODE}"`],
    ['etc/sdkwork.deployment.config.json', `"application": "${APPLICATION_IDENTITY}"`],
    ['etc/client-env.materialization.json', `"application": "${APPLICATION_IDENTITY}"`],
    ['deployments/kubernetes/Chart.yaml', `name: ${APPLICATION_IDENTITY}`],
    ['bin/lib/module.sh', `SDKWORK_MODULE_ID="${APPLICATION_IDENTITY}"`],
    ['packages/client/ui-sdkwork-env/src/env-settings.ts', `.default('${APPLICATION_IDENTITY}')`],
  ]
  for (const [path, expected] of expectations) {
    const text = read(root, path)
    if (text !== '' && !text.includes(expected)) {
      failures.push(`oem identity: ${path} no longer declares ${JSON.stringify(expected)}; the application code must be declared once and read everywhere (${contract})`)
    }
  }
}

/**
 * Check the identity values that must follow the brand manifest rather than a literal.
 *
 * These surfaces are where a rebrand historically stopped: the workflow manifest
 * that names released artifacts, the app-store manifest's desktop id, the
 * installer language resources, the pre-plugin boot page, the installer artwork
 * generator, and the shipped guides' release links.
 * @param root - Repository root.
 * @param brand - Parsed shipped manifest.
 * @param failures - Receives every surface that still names another identity or another product.
 */
function checkBrandDerivedSurfaces(root: string, brand: DesktopBrand | undefined, failures: string[]): void {
  if (brand === undefined) return
  const contract = 'brands/README.md ("OEM-owned surfaces")'
  const workflowText = read(root, 'agent.workflow.json')
  if (workflowText === '') {
    failures.push('oem identity: agent.workflow.json is missing; the release workflow contract is part of the OEM release identity')
  }
  else {
    let workflow: Record<string, unknown> = {}
    try {
      const parsed: unknown = JSON.parse(workflowText)
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) workflow = parsed as Record<string, unknown>
      else failures.push('oem identity: agent.workflow.json must be a JSON object')
    }
    catch {
      failures.push('oem identity: agent.workflow.json is not valid JSON')
    }
    const prefix = nestedJsonField(workflow, 'release', 'artifactPrefix')
    if (prefix !== brand.desktop.artifactPrefix) {
      failures.push(`oem identity: agent.workflow.json release.artifactPrefix is ${JSON.stringify(prefix ?? null)}; expected the shipped brand's ${JSON.stringify(brand.desktop.artifactPrefix)} (${contract})`)
    }
    const repository = nestedJsonField(workflow, 'app', 'repository')
    if (repository !== brand.desktop.releaseRepository) {
      failures.push(`oem identity: agent.workflow.json app.repository is ${JSON.stringify(repository ?? null)}; expected the shipped brand's ${JSON.stringify(brand.desktop.releaseRepository)}`)
    }
    const name = nestedJsonField(workflow, 'app', 'name')
    if (typeof name !== 'string' || !name.includes(brand.displayName)) {
      failures.push(`oem identity: agent.workflow.json app.name is ${JSON.stringify(name ?? null)}; it must name the shipped brand ${JSON.stringify(brand.displayName)}`)
    }
  }
  const appManifestText = read(root, 'agent.app.config.json')
  if (appManifestText === '') {
    failures.push('oem identity: agent.app.config.json is missing; the app-store manifest publishes the installed identity')
  }
  else {
    let desktopAppId: unknown
    try {
      desktopAppId = (JSON.parse(appManifestText) as { app?: { identifiers?: { desktopAppId?: unknown } } }).app?.identifiers?.desktopAppId
    }
    catch {
      failures.push('oem identity: agent.app.config.json is not valid JSON')
    }
    if (desktopAppId !== undefined && desktopAppId !== brand.desktop.appId) {
      failures.push(`oem identity: agent.app.config.json app.identifiers.desktopAppId is ${JSON.stringify(desktopAppId)}; expected the shipped brand's ${JSON.stringify(brand.desktop.appId)}. `
        + 'A second desktop id describes an installation no packaged artifact uses')
    }
  }
  for (const locale of INSTALLER_LOCALES) {
    const path = `apps/desktop/installer/locales/${locale}.json`
    const text = read(root, path)
    if (text === '') {
      failures.push(`oem identity: ${path} is missing; every installer language carries the brand placeholder`)
      continue
    }
    if (!text.includes('{brand}')) {
      failures.push(`oem identity: ${path} no longer spells the product name as the {brand} placeholder; installer copy would ship one brand's name to every build`)
    }
    if (/BirdCoder|DeepSeek Harness/u.test(text)) {
      failures.push(`oem identity: ${path} names a product literally; installer copy must use the {brand} placeholder the packaging run substitutes`)
    }
  }
  const boot = read(root, 'packages/client/web/src/boot-brand.ts')
  if (boot === '') {
    failures.push('oem identity: packages/client/web/src/boot-brand.ts is missing; the pre-plugin boot surface has no brand')
  }
  else if (!boot.includes(`'${brand.displayName}'`)) {
    failures.push(`oem identity: packages/client/web/src/boot-brand.ts no longer shows the shipped brand display name ${JSON.stringify(brand.displayName)}`)
  }
  const artwork = read(root, 'apps/desktop/scripts/generate-installer-brand.mjs')
  if (artwork === '') {
    failures.push('oem identity: apps/desktop/scripts/generate-installer-brand.mjs is missing; installer artwork is build-time identity')
  }
  else if (!artwork.includes('resolveBrand(')) {
    failures.push('oem identity: apps/desktop/scripts/generate-installer-brand.mjs no longer takes the wordmark from resolveBrand(); a second brand would render the shipped brand\'s name')
  }
  const hostPort = read(root, 'apps/desktop-host/src/web-port.ts')
  if (hostPort === '') {
    failures.push('oem identity: apps/desktop-host/src/web-port.ts is missing; the Host Web port is a brand-owned launch fact')
  }
  else if (/DEFAULT_WEB_PORT\s*=\s*\d/u.test(hostPort)) {
    failures.push('oem identity: apps/desktop-host/src/web-port.ts declares a fixed default Web port; every fixed port equals one brand\'s port, so the Host must require DSH_DESKTOP_HOST_WEB_PORT')
  }
  const clientLocale = read(root, 'packages/client/locale/src/client/index.ts')
  if (clientLocale === '') {
    failures.push('oem identity: packages/client/locale/src/client/index.ts is missing; the pre-projection brand fallback lives there')
  }
  else if (!clientLocale.includes(`'${brand.displayName}'`)) {
    failures.push(`oem identity: packages/client/locale/src/client/index.ts no longer falls back to the shipped brand display name ${JSON.stringify(brand.displayName)}; a page without the OEM projection would render another product's name`)
  }
  const desktopLocale = read(root, 'apps/desktop/src/locale.ts')
  if (!desktopLocale.includes('DESKTOP_DEFAULT_COMMAND')) {
    failures.push('oem identity: apps/desktop/src/locale.ts no longer substitutes the brand command; a second brand would teach users the shipped command')
  }
  const desktopMain = read(root, 'apps/desktop/src/main.ts')
  if (!/resolveDesktop(?:Startup)?Locale\([^\n]*brand\.desktop\.commandName/u.test(desktopMain)) {
    failures.push('oem identity: apps/desktop/src/main.ts no longer resolves the Desktop dictionary with brand.desktop.commandName')
  }
  for (const candidate of readBrands()) {
    if (candidate.key === brand.key) continue
    // A non-shipped brand inherits the shipped OEM defaults unless it ships its
    // own profile. Those defaults spell one brand (display name and IAM callback
    // scheme), so the second brand must override them in data.
    const path = `brands/${candidate.key}.oem.json`
    const text = read(root, path)
    if (text === '') {
      failures.push(`oem identity: ${path} is missing; a brand other than the shipped one must ship an OEM profile naming its display brand and its own IAM callback scheme, or it renders the shipped brand's copy`)
      continue
    }
    let profile: Record<string, unknown>
    try {
      const parsed: unknown = JSON.parse(text)
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        failures.push(`oem identity: ${path} must be a JSON object`)
        continue
      }
      profile = parsed as Record<string, unknown>
    }
    catch {
      failures.push(`oem identity: ${path} is not valid JSON`)
      continue
    }
    const declaredName = nestedJsonField(profile, 'brand', 'name')
    const redirect = nestedJsonField(profile, 'sdkwork', 'iamRedirectUri')
    if (declaredName !== candidate.displayName) {
      failures.push(`oem identity: ${path} brand.name is ${JSON.stringify(declaredName ?? null)}; expected ${JSON.stringify(candidate.displayName)}`)
    }
    if (typeof redirect !== 'string' || !redirect.startsWith(`${candidate.desktop.protocol}://`)) {
      failures.push(`oem identity: ${path} sdkwork.iamRedirectUri must start with the brand protocol ${JSON.stringify(`${candidate.desktop.protocol}://`)}; found ${JSON.stringify(redirect ?? null)}`)
    }
  }
  for (const guide of SHIPPED_GUIDES) {
    const text = read(root, guide)
    if (text === '') {
      failures.push(`oem identity: ${guide} is missing; the shipped guides are part of the release identity`)
      continue
    }
    if (FOREIGN_RELEASE_URL.test(text)) {
      failures.push(`oem identity: ${guide} links another product's release repository; the shipped guides must name ${brand.desktop.releaseRepository}`)
    }
  }
}

/**
 * Check no packaging surface pins the installed application identity.
 *
 * The identifier decides the Windows installer GUID, so a template or a workflow
 * default carrying one product's app id makes the other product's installer
 * upgrade it in place. The brand resolver is the only owner.
 * @param root - Repository root.
 * @param failures - Receives every surface that pins an identifier or stopped using the brand.
 */
function checkPackagingApplicationIdentity(root: string, failures: string[]): void {
  for (const path of PACKAGING_IDENTITY_SURFACES) {
    const text = read(root, path)
    if (text === '') {
      failures.push(`oem identity: ${path} is missing; packaging inputs are part of the OEM release contract (brands/README.md)`)
      continue
    }
    if (PINNED_APP_ID.test(text)) {
      failures.push(`oem identity: ${path} assigns DSH_DESKTOP_APP_ID; the installed identity must come from the selected brand manifest, `
        + 'because electron-builder hashes it into the Windows installer GUID and a pinned value installs this build over the product it names')
    }
  }
  const builder = read(root, 'apps/desktop/scripts/electron-builder-config.mjs')
  if (!builder.includes('resolveBrandApplicationId(')) {
    failures.push('oem identity: apps/desktop/scripts/electron-builder-config.mjs no longer takes its appId from resolveBrandApplicationId; '
      + 'a lane setting could hand the build another product\'s installer identity again')
  }
  if (!builder.includes('resolveBrandReleaseRepository(')) {
    failures.push('oem identity: apps/desktop/scripts/electron-builder-config.mjs no longer takes its update feed from '
      + 'resolveBrandReleaseRepository; a packaged shell would offer another product\'s release as its own update')
  }
  if (FOREIGN_RELEASE_REPOSITORY.test(builder)) {
    failures.push('oem identity: apps/desktop/scripts/electron-builder-config.mjs names a release repository literally; '
      + 'each brand\'s `desktop.releaseRepository` must decide where its updater reads latest.yml')
  }
  // The packaged artifact is read back to prove it carries the identity this lane
  // packaged. Omitting the repository makes the update-feed assertion dead: an
  // artifact whose updater reads `latest.yml` from another brand would ship.
  if (!builder.includes('releaseRepository: brand.desktop.releaseRepository')) {
    failures.push('oem identity: apps/desktop/scripts/electron-builder-config.mjs no longer passes releaseRepository to '
      + 'verifyPackagedApplicationIdentity; the packaged artifact would not be checked against the brand\'s update feed')
  }
  // One Deploy feed prefix holds one `latest` pointer, so the stream is brand-scoped.
  if (!builder.includes('DESKTOP_AUTO_UPDATE_BRAND')) {
    failures.push('oem identity: apps/desktop/scripts/electron-builder-config.mjs no longer scopes the Deploy update stream to the '
      + 'brand; a sibling brand would resolve its updates under the shipped brand\'s `latest` pointer')
  }
  // The uninstaller keeps upstream's `!define /ifndef` command keys, which name
  // another application; the brand's own must be defined first on every lane.
  if (!builder.includes('installBrandCommandDefines(brand)')) {
    failures.push('oem identity: apps/desktop/scripts/electron-builder-config.mjs no longer defines the brand\'s command keys; '
      + 'an uninstaller would fall back to another application\'s registry keys and protocol handler')
  }
  // The packaged Bot workspace lives in the brand home, never in one directory
  // every installed brand shares.
  const openMausBot = read(root, 'apps/desktop/src/openmausbot/index.ts')
  if (!openMausBot.includes('brandHome:')) {
    failures.push('oem identity: apps/desktop/src/openmausbot/index.ts no longer resolves the Bot workspace through the brand home; '
      + 'two installed brands would share one embedded application\'s lease, bots and provider rows')
  }
}

/**
 * Check the shell derives its protocol and command copy from the manifest.
 * @param root - Repository root.
 * @param brand - Parsed shipped manifest.
 * @param failures - Receives every literal identity the shell hardcodes.
 */
function checkShell(root: string, brand: DesktopBrand | undefined, failures: string[]): void {
  const main = read(root, 'apps/desktop/src/main.ts')
  if (!main.includes('setAsDefaultProtocolClient(brand.desktop.protocol)')) {
    failures.push('oem identity: apps/desktop/src/main.ts no longer registers brand.desktop.protocol; the shell would claim the wrong URL scheme')
  }
  if (!main.includes('DSH_DESKTOP_HOST_WEB_PORT: hostWebPort(brand, hostEnvironment)')) {
    failures.push('oem identity: apps/desktop/src/main.ts no longer hands the Desktop Host the brand Web port; '
      + 'two installed brands would contend for one listener and the second launch would fail with EADDRINUSE')
  }
  if (main.includes(`${SHIPPED_IDENTITY.protocol}://`)) {
    failures.push(`oem identity: apps/desktop/src/main.ts spells ${JSON.stringify(`${SHIPPED_IDENTITY.protocol}://`)} literally; the scheme must come from the brand manifest`)
  }
  const packageManifest = read(root, 'apps/desktop/package.json')
  const productName = /"productName":\s*"([^"]+)"/u.exec(packageManifest)?.[1]
  if (productName !== SHIPPED_IDENTITY.productName) {
    failures.push(`oem identity: apps/desktop/package.json productName is ${JSON.stringify(productName ?? null)}; expected ${JSON.stringify(SHIPPED_IDENTITY.productName)}. `
      + 'Electron names userData, the logs directory, the single-instance lock and the installer directory after it')
  }
  const locale = read(root, 'apps/desktop/src/locale.ts')
  if (locale.includes('birdcoder')) {
    failures.push(`oem identity: apps/desktop/src/locale.ts still names the birdcoder command; the command copy must name ${SHIPPED_IDENTITY.commandName}`)
  }
  if (!locale.includes(`${SHIPPED_IDENTITY.commandName} --version`)) {
    failures.push(`oem identity: apps/desktop/src/locale.ts no longer tells users to run ${SHIPPED_IDENTITY.commandName} --version`)
  }
  for (const [path, token] of [
    ['apps/desktop/cli/aidaxuesheng', `MacOS/${SHIPPED_IDENTITY.executableName}`],
    ['apps/desktop/cli/aidaxuesheng.cmd', `${SHIPPED_IDENTITY.executableName}.exe`],
    ['apps/desktop/cli/aidaxuesheng', '@BRAND_HOME@'],
    ['apps/desktop/cli/aidaxuesheng.cmd', '@BRAND_HOME@'],
  ] as const) {
    if (!read(root, path).includes(token)) failures.push(`oem identity: ${path} no longer carries ${JSON.stringify(token)}`)
  }
  if (brand === undefined) return
  for (const suffix of ['', '.cmd']) {
    if (!existsSync(join(root, 'apps/desktop/cli', `${brand.desktop.commandName}${suffix}`))) {
      failures.push(`oem identity: apps/desktop/cli/${brand.desktop.commandName}${suffix} is missing; prepare-cli.ts reads the shipped brand's template`)
    }
  }
}

/**
 * Check the OEM IAM callback and client keep the shipped brand's URL scheme.
 * @param root - Repository root.
 * @param brand - Parsed shipped manifest.
 * @param failures - Receives every default that drifted from the brand protocol.
 */
function checkIamCallback(root: string, brand: DesktopBrand | undefined, failures: string[]): void {
  if (brand === undefined) return
  for (const path of ['packages/host/sdkwork-oem/src/config.ts', 'packages/client/ui-primitives/src/client/oem-brand.ts']) {
    const match = /DEFAULT_IAM_REDIRECT_URI\s*=\s*'([^']+)'/u.exec(read(root, path))
    if (match === null) {
      failures.push(`oem identity: ${path} no longer declares DEFAULT_IAM_REDIRECT_URI`)
      continue
    }
    const uri = match[1] ?? ''
    if (!uri.startsWith(`${brand.desktop.protocol}://`)) {
      failures.push(`oem identity: ${path} ships ${JSON.stringify(uri)}; the scheme must be the desktop brand's ${JSON.stringify(brand.desktop.protocol)} or the packaged login callback never arrives`)
    }
    const client = /DEFAULT_IAM_CLIENT_ID\s*=\s*'([^']+)'/u.exec(read(root, path))
    if (client === null) {
      failures.push(`oem identity: ${path} no longer declares DEFAULT_IAM_CLIENT_ID`)
    } else if (client[1] !== brand.desktop.protocol) {
      failures.push(`oem identity: ${path} ships OAuth client ${JSON.stringify(client[1])}; it must be the desktop brand's ${JSON.stringify(brand.desktop.protocol)} so a tenant registers one public client per brand`)
    }
  }
}

/**
 * Check the uninstaller retires only this brand's Electron data.
 * @param root - Repository root.
 * @param failures - Receives a hardcoded or missing removal target.
 */
function checkUninstaller(root: string, failures: string[]): void {
  const script = read(root, 'apps/desktop/installer/uninstall.nsh')
  if (!script.includes('$APPDATA\\${PRODUCT_NAME}')) {
    failures.push('oem identity: apps/desktop/installer/uninstall.nsh no longer removes $APPDATA\\${PRODUCT_NAME}; it must target this brand\'s userData directory')
  }
  if (/\$APPDATA\\BirdCoder/u.test(script)) {
    failures.push('oem identity: apps/desktop/installer/uninstall.nsh hardcodes %APPDATA%\\BirdCoder; an uninstall must not delete the other brand\'s data')
  }
}

/**
 * Check the development lanes derive their ports and home from the brand.
 * @param root - Repository root.
 * @param failures - Receives every lane that lost its brand derivation.
 */
function checkDevelopmentLane(root: string, failures: string[]): void {
  const dev = read(root, 'apps/desktop/scripts/dev.ts')
  for (const token of ['developmentLanePorts(brand)', 'developmentLaneHome({', 'lanePorts.inspectors[lane]']) {
    if (!dev.includes(token)) {
      failures.push(`oem identity: apps/desktop/scripts/dev.ts no longer derives its lanes (${JSON.stringify(token)}); `
        + 'a development shell would bind an installed brand\'s Web port or inspector port, or write into another brand\'s Harness home')
    }
  }
  const lane = read(root, 'apps/desktop/scripts/development-identity.ts')
  for (const token of ['brand.desktop.webPort', 'BRAND_PORT_BLOCK']) {
    if (!lane.includes(token)) {
      failures.push(`oem identity: apps/desktop/scripts/development-identity.ts no longer takes the lane ports from the brand block (no ${JSON.stringify(token)})`)
    }
  }
}

/**
 * Check every brand the repository ships claims a disjoint block of loopback ports.
 *
 * Two installed brands, their two source lanes and each lane's three inspectors
 * draw from one block per brand, so an overlap would surface as the second
 * application failing to start rather than as a test failure.
 * @param root - Repository root.
 * @param failures - Receives every overlapping pair and every manifest the check cannot read.
 */
function checkBrandPorts(root: string, failures: string[]): void {
  let brands: DesktopBrand[]
  try {
    brands = readBrands(join(root, 'brands'))
  } catch (error) {
    failures.push(`oem identity: brands/ is not readable as a manifest set: ${error instanceof Error ? error.message : String(error)}`)
    return
  }
  for (const collision of brandPortCollisions(brands)) {
    failures.push(`oem identity: ${collision}; give each brand its own desktop.webPort block so both installed applications can listen at once`)
  }
}

/**
 * Check a packaged launch of the shipped brand creates and uses its own home
 * while leaving the upstream `~/.dsh` exactly as it found it.
 * @param brand - Parsed shipped manifest.
 * @param failures - Receives the home the shipped brand resolved instead of its own.
 */
function checkHomeIsolation(brand: DesktopBrand | undefined, failures: string[]): void {
  if (brand === undefined) return
  const directory = mkdtempSync(join(tmpdir(), 'dsh-oem-home-'))
  try {
    mkdirSync(join(directory, '.dsh'))
    writeFileSync(join(directory, '.dsh', 'credentials.yaml'), 'upstream')
    const env: Record<string, string | undefined> = {}
    const result = applyBrandHome({ brand, env, homeDirectory: directory })
    if (result.source !== 'brand' || result.home !== join(directory, brand.home.dirName)) {
      failures.push(`oem identity: a packaged launch of the shipped brand resolved ${JSON.stringify(result.home)} (${result.source}) `
        + `instead of ${JSON.stringify(join(directory, brand.home.dirName))}; the ~/.dsh fallback must not return for any brand`)
      return
    }
    if (!existsSync(join(directory, brand.home.dirName))) {
      failures.push(`oem identity: a packaged launch of the shipped brand did not create ${JSON.stringify(join(directory, brand.home.dirName))}`)
    }
    if (readFileSync(join(directory, '.dsh', 'credentials.yaml'), 'utf8') !== 'upstream') {
      failures.push('oem identity: a packaged launch rewrote the upstream ~/.dsh; the brand home must be created beside it, never moved or linked over it')
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

/** One profile-gated developer scene surface and the client entry that must gate it. */
interface ProductSurface {
  /** The `ui` profile field the shipped defaults set to false. */
  readonly field: string
  /** The `ui-primitives` reader every client gate uses. */
  readonly reader: string
  /** Client entry file that reads the field. */
  readonly file: string
  /** Statement that must run before the surface registers any seat. */
  readonly gate: string
  /** Registration call sites the gate must precede when they exist. */
  readonly markers: readonly string[]
}

/** The developer scene chrome: a false flag means the seats never mount. */
const SCENE_SURFACES: readonly ProductSurface[] = [
  {
    field: 'sceneSwitcher',
    reader: 'readOemSceneSwitcher',
    file: 'packages/client/ui-sdkwork-app-modes/src/client/index.ts',
    gate: 'if (showSceneSwitcher) {',
    markers: [
      "ctx.slots.inject('conversation.hero.modeSwitch'",
      "ctx.slots.inject('conversation.hero.dock'",
      "ctx.slots.inject('settings.general.item'",
    ],
  },
  {
    field: 'skillTags',
    reader: 'readOemSkillTags',
    file: 'packages/client/ui-sdkwork-app-modes/src/client/index.ts',
    gate: 'if (showSkillTags) {',
    markers: [
      "id: 'hero-scene-skills'",
      "id: 'hero-scene-skills-cold'",
    ],
  },
]

/**
 * The SDKWork storefront quick entries the shipped profile hides. The plugins
 * stay mounted — the row, its page, and its Sidebar settings switch all exist —
 * so a false flag only ships the row hidden; the user's own switch always wins.
 */
const MARKETPLACE_ENTRIES: readonly {
  /** The `ui` profile field the shipped defaults set to false. */
  readonly field: string
  /** The `ui-primitives` reader the sidebar layout uses. */
  readonly reader: string
  /** The `sidebar.actions` registration id the row ships hidden under. */
  readonly id: string
}[] = [
  { field: 'appStore', reader: 'readOemAppStore', id: 'sdkwork-appstore' },
  { field: 'templateLibrary', reader: 'readOemTemplateLibrary', id: 'sdkwork-template-library' },
  { field: 'demandHall', reader: 'readOemDemandHall', id: 'sdkwork-demand-hall' },
]

/**
 * Check the OEM product-surface contract: the developer scene chrome never
 * mounts under the shipped profile, and the SDKWork storefront rows ship hidden
 * in the sidebar while staying switchable by the user.
 *
 * A merge that mounts the scene seats unconditionally, drops a storefront id
 * from the sidebar's shipped-hidden list, or removes the explicit-show list
 * changes what every user sees even though no brand value moved.
 * @param root - Repository root.
 * @param failures - Receives every surface that stopped matching the contract.
 */
function checkProductChrome(root: string, failures: string[]): void {
  const config = read(root, 'packages/host/sdkwork-oem/src/config.ts')
  const primitives = read(root, 'packages/client/ui-primitives/src/client/oem-brand.ts')
  const agents = read(root, 'AGENTS.md')
  const brands = read(root, 'brands/README.md')
  const layout = read(root, 'packages/client/ui-sdkwork-sidebar/src/client/layout.ts')
  for (const surface of SCENE_SURFACES) {
    const contract = 'AGENTS.md, "OEM scene chrome"'
    if (!config.includes(`readonly ${surface.field}: boolean`)) {
      failures.push(`oem identity: packages/host/sdkwork-oem/src/config.ts no longer declares the ${JSON.stringify(`ui.${surface.field}`)} field; `
        + `the shipped profile must hide that surface by default (${contract})`)
    }
    if (!config.includes(`${surface.field}: false`)) {
      failures.push(`oem identity: the shipped profile no longer defaults ${JSON.stringify(`ui.${surface.field}`)} to false; `
        + `the surface would mount on every deployment (${contract})`)
    }
    if (!primitives.includes(`export function ${surface.reader}`)
      || !primitives.includes(`readOemChromeFlag(source, '${surface.field}')`)) {
      failures.push(`oem identity: packages/client/ui-primitives/src/client/oem-brand.ts no longer exports ${JSON.stringify(surface.reader)} `
        + `reading ${JSON.stringify(surface.field)}; every client gate reads the page-projection flag through this module`)
    }
    const text = read(root, surface.file)
    if (!text.includes(surface.gate)) {
      failures.push(`oem identity: ${surface.file} no longer gates its registrations with ${JSON.stringify(surface.gate)}; `
        + `the surface would mount on every deployment (${contract})`)
      continue
    }
    const gateAt = text.indexOf(surface.gate)
    for (const marker of surface.markers) {
      const markerAt = text.indexOf(marker)
      if (markerAt !== -1 && markerAt < gateAt) {
        failures.push(`oem identity: ${surface.file} registers ${JSON.stringify(marker)} before the OEM gate; `
          + `a merge mounted the surface outside the profile-gated branch (${contract})`)
      }
    }
  }
  for (const entry of MARKETPLACE_ENTRIES) {
    const contract = 'AGENTS.md, "OEM marketplace surfaces"'
    if (!config.includes(`readonly ${entry.field}: boolean`)) {
      failures.push(`oem identity: packages/host/sdkwork-oem/src/config.ts no longer declares the ${JSON.stringify(`ui.${entry.field}`)} field; `
        + `the shipped profile must hide that sidebar row by default (${contract})`)
    }
    if (!config.includes(`${entry.field}: false`)) {
      failures.push(`oem identity: the shipped profile no longer defaults ${JSON.stringify(`ui.${entry.field}`)} to false; `
        + `the row would ship visible on every deployment (${contract})`)
    }
    if (!primitives.includes(`export function ${entry.reader}`)
      || !primitives.includes(`readOemChromeFlag(source, '${entry.field}')`)) {
      failures.push(`oem identity: packages/client/ui-primitives/src/client/oem-brand.ts no longer exports ${JSON.stringify(entry.reader)} `
        + `reading ${JSON.stringify(entry.field)}; the sidebar's shipped-hidden default reads the page projection through it`)
    }
    if (!layout.includes(`id: '${entry.id}', shipsVisible: ${entry.reader}`)) {
      failures.push(`oem identity: packages/client/ui-sdkwork-sidebar/src/client/layout.ts no longer ships ${JSON.stringify(entry.id)} hidden `
        + `through ${JSON.stringify(entry.reader)}; the storefront row would show in the sidebar of every shipped build (${contract})`)
    }
  }
  if (!layout.includes('export function shippedHiddenEntryIds')) {
    failures.push('oem identity: packages/client/ui-sdkwork-sidebar/src/client/layout.ts no longer exposes shippedHiddenEntryIds; '
      + 'the sidebar would lose the profile-driven shipped default (AGENTS.md, "OEM marketplace surfaces")')
  }
  if (!layout.includes('readonly shown: readonly string[]')) {
    failures.push('oem identity: packages/client/ui-sdkwork-sidebar/src/client/layout.ts no longer stores the ids the user explicitly showed; '
      + 'a merge would re-hide a storefront row the user turned on')
  }
  for (const field of [...SCENE_SURFACES.map(surface => surface.field), ...MARKETPLACE_ENTRIES.map(entry => entry.field)]) {
    if (!agents.includes(`ui.${field}`)) {
      failures.push(`oem identity: AGENTS.md no longer names ${JSON.stringify(`ui.${field}`)}; the product-surface contract was dropped`)
    }
    if (!brands.includes(`ui.${field}`)) {
      failures.push(`oem identity: brands/README.md no longer records ${JSON.stringify(`ui.${field}`)} in the OEM-owned surfaces`)
    }
  }
  if (!agents.includes('## OEM scene chrome (merge-stable contract)')) {
    failures.push('oem identity: AGENTS.md no longer states "## OEM scene chrome (merge-stable contract)"; '
      + 'the merge rule for the hero scene pills and the skill-tag strip was dropped')
  }
  if (!agents.includes('## OEM marketplace surfaces (merge-stable contract)')) {
    failures.push('oem identity: AGENTS.md no longer states "## OEM marketplace surfaces (merge-stable contract)"; '
      + 'the merge rule for the App Store, template library and demand hall was dropped')
  }
  const skills = read(root, 'packages/client/ui-sdkwork-skills/src/client/index.ts')
  if (!skills.includes('readOemSkillTags()')) {
    failures.push('oem identity: packages/client/ui-sdkwork-skills/src/client/index.ts no longer reads readOemSkillTags(); '
      + 'the Skills page would offer a strip switch that renders nothing')
  }
  const hero = read(root, 'packages/client/ui-conversation/src/client/locales.ts')
  if (!hero.includes("'hero.headline': '帮助大学生成长与实现梦想'")) {
    failures.push('oem identity: packages/client/ui-conversation/src/client/locales.ts no longer carries the shipped zh hero line; '
      + 'a merge restored the upstream tagline instead of the OEM positioning')
  }
  if ((hero.match(/'hero\.headline'/gu) ?? []).length !== 8) {
    failures.push('oem identity: packages/client/ui-conversation/src/client/locales.ts no longer carries one hero.headline per locale; '
      + 'a merge left a locale on the upstream tagline')
  }
}

/**
 * Check the startup icon: every surface resolves the canonical product raster,
 * the profile cannot select another image, and the packaged targets name it.
 * @param root - Repository root.
 * @param failures - Receives every surface that stopped carrying the icon.
 */
function checkStartupIcon(root: string, failures: string[]): void {
  const icon = read(root, 'apps/desktop/src/app-icon.ts')
  for (const token of ["WINDOW_ICON_RELATIVE_PATH = join('build', 'icon.png')",
    'export function resolveApplicationIcon', 'export function resolveWindowIcon']) {
    if (!icon.includes(token)) {
      failures.push(`oem identity: apps/desktop/src/app-icon.ts no longer carries ${JSON.stringify(token)}; `
        + 'the startup icon would fall back to the Electron default')
    }
  }
  if (icon.includes('readOem') || icon.includes('__DSH_OEM__')) {
    failures.push('oem identity: apps/desktop/src/app-icon.ts reads OEM state; the startup icon must stay build-time identity '
      + '(AGENTS.md, "OEM startup icon")')
  }
  const main = read(root, 'apps/desktop/src/main.ts')
  for (const token of ['resolveApplicationIcon(app.getAppPath())', 'app.dock?.setIcon(startupIcon)',
    'setAppUserModelId?.(brand.desktop.appId)']) {
    if (!main.includes(token)) {
      failures.push(`oem identity: apps/desktop/src/main.ts no longer carries ${JSON.stringify(token)}; `
        + 'the Dock or Windows taskbar would lose the product icon')
    }
  }
  const welcome = read(root, 'apps/desktop/src/welcome-window.ts')
  if (!welcome.includes('resolveWindowIcon(app.getAppPath())')) {
    failures.push('oem identity: apps/desktop/src/welcome-window.ts no longer gives the first window the product icon')
  }
  const builder = read(root, 'apps/desktop/scripts/electron-builder-config.mjs')
  for (const token of ["brandIcon('build/icon.icns')", "brandIcon('build/icon.ico')", "brandIcon('build/icon.png')", 'windowIcon,']) {
    if (!builder.includes(token)) {
      failures.push(`oem identity: apps/desktop/scripts/electron-builder-config.mjs no longer carries ${JSON.stringify(token)}`)
    }
  }
  const oemConfig = read(root, 'packages/host/sdkwork-oem/src/config.ts')
  if (!oemConfig.includes('if (source.icon !== undefined)')) {
    failures.push('oem identity: packages/host/sdkwork-oem/src/config.ts no longer rejects a profile-supplied startup icon; '
      + 'a deployment could select another image at runtime')
  }
  for (const asset of ['apps/desktop/build/icon.png', 'apps/desktop/build/icon.ico', 'apps/desktop/build/icon.icns',
    'apps/desktop/resources/icon.png', 'apps/desktop/resources/icon-windows.png', 'apps/desktop/resources/icon-macos.png',
    'apps/desktop/resources/tray-windows.ico', 'apps/desktop/renderer/assets/welcome-bird.png',
    'apps/desktop/renderer/assets/welcome-bird-2x.png']) {
    if (!existsSync(join(root, asset))) {
      failures.push(`oem identity: ${asset} is missing; the startup icon rasters are build-time product identity`)
    }
  }
  const agents = read(root, 'AGENTS.md')
  if (!agents.includes('## OEM startup icon (merge-stable contract)')) {
    failures.push('oem identity: AGENTS.md no longer states "## OEM startup icon (merge-stable contract)"')
  }
  for (const token of ['brand.icon', 'ui.icon']) {
    if (!agents.includes(token)) {
      failures.push(`oem identity: AGENTS.md no longer states ${JSON.stringify(token)} is rejected for the startup icon`)
    }
  }
}

/**
 * Check the product's own display identity on the surfaces a person reads.
 *
 * The About surface, its dictionaries, the web build's published names, and the
 * product profile the Host serves all name this product. An upstream merge that
 * restores the reference product's name, positioning, vendor, or product key is
 * the regression these checks exist for (AGENTS.md, "OEM display copy").
 * @param root - Repository root.
 * @param failures - Receives every display surface that stopped naming this product.
 */
function checkDisplayCopy(root: string, failures: string[]): void {
  const aboutCopy = 'packages/client/ui-sdkwork-about/src/client/locales.ts'
  const copy = read(root, aboutCopy)
  if (!copy.includes("'hero.tagline': '你的 AI 学习伙伴'")) {
    failures.push(`oem identity: ${aboutCopy} no longer carries the shipped product positioning; `
      + 'a merge restored the reference product slogan instead of this product\'s line')
  }
  if (/编程工作台|coding workbench/u.test(copy)) {
    failures.push(`oem identity: ${aboutCopy} still describes the reference product; `
      + 'the About surface must present this product (AGENTS.md, "OEM display copy")')
  }
  const factsPath = 'packages/client/ui-sdkwork-about/src/client/installation-facts.ts'
  const facts = read(root, factsPath)
  if (!facts.includes("SHIPPED_PRODUCT_APP_KEY = 'aidaxuesheng'")) {
    failures.push(`oem identity: ${factsPath} no longer carries the shipped brand's product key; `
      + 'the About surface would show another product identifier')
  }
  for (const foreignKey of ['birdcoder', 'sdkwork-birdcoder2']) {
    if (new RegExp(`SHIPPED_PRODUCT_APP_KEY = '${foreignKey}'`, 'u').test(facts)) {
      failures.push(`oem identity: ${factsPath} presents ${foreignKey} as the product key; `
        + 'the application-family code is an internal namespace, never the product identity')
    }
  }
  const aboutContentPath = 'packages/client/ui-sdkwork-about/src/client/AboutContent.tsx'
  if (!read(root, aboutContentPath).includes('readOemProductKey()')) {
    failures.push(`oem identity: ${aboutContentPath} no longer reads the deployment product key; `
      + 'an OEM deployment could not restate its own 产品标识')
  }
  const shippedProfilePath = 'brands/aidaxuesheng.oem.json'
  try {
    const profile = JSON.parse(read(root, shippedProfilePath)) as { brand?: { productKey?: unknown } }
    if (profile.brand?.productKey !== 'aidaxuesheng') {
      failures.push(`oem identity: ${shippedProfilePath} brand.productKey is ${JSON.stringify(profile.brand?.productKey ?? null)}; `
        + 'the shipped profile must declare the brand product key')
    }
  } catch {
    failures.push(`oem identity: ${shippedProfilePath} is missing or not valid JSON`)
  }
  const hostOemProductKey = read(root, 'packages/host/sdkwork-oem/src/config.ts')
  for (const token of ['readonly productKey: string', "optionalString(brand, 'productKey', 'brand.productKey')"]) {
    if (!hostOemProductKey.includes(token)) {
      failures.push(`oem identity: packages/host/sdkwork-oem/src/config.ts no longer carries ${JSON.stringify(token)}`)
    }
  }
  const contentPath = 'packages/client/ui-sdkwork-about/src/client/AboutContent.tsx'
  const content = read(root, contentPath)
  for (const token of ['readOemBrandTagline()', 'readOemCompanyName()']) {
    if (!content.includes(token)) {
      failures.push(`oem identity: ${contentPath} no longer reads ${JSON.stringify(token)}; `
        + 'the About surface would pin the shipped positioning or publisher under an OEM profile')
    }
  }
  const oemBrandPath = 'packages/client/ui-primitives/src/client/oem-brand.ts'
  const oemBrand = read(root, oemBrandPath)
  if (!oemBrand.includes("DEFAULT_COMPANY_NAME = 'SDKWork'")) {
    failures.push(`oem identity: ${oemBrandPath} no longer ships the publisher name; `
      + 'a page without the OEM projection would name the product instead of the vendor')
  }
  if (!oemBrand.includes('export function readOemBrandTagline')) {
    failures.push(`oem identity: ${oemBrandPath} no longer reads the deployment positioning (` + 'brand.tagline)')
  }
  const webBrandPath = 'apps/web/scripts/build-brand.ts'
  const webBrand = read(root, webBrandPath)
  if (!webBrand.includes("DEFAULT_BRAND_KEY = 'aidaxuesheng'")) {
    failures.push(`oem identity: ${webBrandPath} no longer ships the shipped brand as the default selection`)
  }
  if (!webBrand.includes('export function resolveBuildNames')) {
    failures.push(`oem identity: ${webBrandPath} no longer resolves the manifest's per-locale names`)
  }
  const vitePath = 'apps/web/vite.config.ts'
  if (!read(root, vitePath).includes('window.__DSH_APP_NAMES__')) {
    failures.push(`oem identity: ${vitePath} no longer publishes __DSH_APP_NAMES__; `
      + 'the boot page and the locale registry would fall back to one literal name')
  }
  const productPath = 'crates/sdkwork-birdcoder2-installation-service/src/model.rs'
  const product = read(root, productPath)
  for (const token of ['name: "AI学伴"', 'vendor: "SDKWork"', 'app_key: "aidaxuesheng"']) {
    if (!product.includes(token)) {
      failures.push(`oem identity: ${productPath} no longer ships ${token}; `
        + 'a connected About read would name another product or vendor')
    }
  }
  const hostOemPath = 'packages/host/sdkwork-oem/src/config.ts'
  if (!read(root, hostOemPath).includes('readonly tagline: string')) {
    failures.push(`oem identity: ${hostOemPath} no longer carries brand.tagline; `
      + 'a deployment could not state its own product positioning')
  }
  // A product name spelled into a runtime string bypasses the token substitution,
  // so it survives every rebrand and names the previous deployment on screen.
  for (const path of [
    'packages/client/ui-sdkwork-deploy/src/client/deployConversation.ts',
    'packages/client/ui-sdkwork-knowledge/src/client/knowledgeConversation.ts',
  ]) {
    const source = read(root, path)
    if (source.includes('AI学伴')) {
      failures.push(`oem identity: ${path} spells the product name in a runtime message; `
        + 'read the brand (readOemBrandNameForLocale) instead of hardcoding one deployment')
    }
    if (!source.includes('readOemBrandNameForLocale()')) {
      failures.push(`oem identity: ${path} no longer reads the page brand for its signed-out message`)
    }
  }
  const messageCopyPath = 'packages/client/ui-sdkwork-message-center/src/client/locales.ts'
  if (read(root, messageCopyPath).includes('AI学伴')) {
    failures.push(`oem identity: ${messageCopyPath} spells the product name in dictionary copy; `
      + 'dictionaries must carry the BirdCoder substitution token')
  }
  const consoleMirrorPath = 'packages/client/ui-sdkwork-apikey/src/client/consoleApiKeysMessages.ts'
  if (/Birdcoder/u.test(read(root, consoleMirrorPath))) {
    failures.push(`oem identity: ${consoleMirrorPath} still spells the predecessor product; `
      + 'the vendored console rows interpolate {{platformName}} from the brand projection')
  }
  const relayPath = 'packages/llm/llm-pi-ai/src/relay.ts'
  const relay = read(root, relayPath)
  if (relay.includes("displayName: 'BirdCoder'")) {
    failures.push(`oem identity: ${relayPath} still names the relay provider card BirdCoder; `
      + 'the Models page shows the shipped brand (AI学伴)')
  }
  if (!relay.includes("displayName: 'AI学伴'")) {
    failures.push(`oem identity: ${relayPath} no longer ships the brand-named relay provider card`)
  }
  const skillsPath = 'packages/client/ui-sdkwork-skills/src/index.ts'
  if (/BirdCoder/u.test(read(root, skillsPath))) {
    failures.push(`oem identity: ${skillsPath} spells the predecessor product in the suppression copy; `
      + 'skill transcript text stays brand-neutral')
  }
  const ccSwitchPath = 'packages/client/ui-sdkwork-import-to/src/client/ccSwitch/builders/claude.ts'
  if (!read(root, ccSwitchPath).includes("CLAUDE_DESKTOP_PROFILE_NAME = 'AI学伴'")) {
    failures.push(`oem identity: ${ccSwitchPath} no longer registers the brand name as the Claude Desktop profile`)
  }
  const websitePath = 'website/.vitepress/config.ts'
  if (!read(root, websitePath).includes("title: 'AI学伴'")) {
    failures.push(`oem identity: ${websitePath} no longer titles the documentation site with the shipped brand`)
  }
  const installerHeaderPath = 'apps/desktop/installer/installer-product-name.h'
  const installerHeader = read(root, installerHeaderPath)
  if (installerHeader.includes('BirdCoder')) {
    failures.push(`oem identity: ${installerHeaderPath} falls back to the predecessor product name; `
      + 'a bare checkout must still draw the shipped brand')
  }
  if (!installerHeader.includes('AI\\u5B66\\u4F34')) {
    failures.push(`oem identity: ${installerHeaderPath} no longer carries the shipped installer product name`)
  }
  const botProfilePath = 'apps/desktop/src/openmausbot/profile.ts'
  const botProfile = read(root, botProfilePath)
  for (const token of ["displayName: 'AI学伴'", "relayUrl: 'https://api." + SHIPPED_DOMAIN + "/v1'"]) {
    if (!botProfile.includes(token)) {
      failures.push(`oem identity: ${botProfilePath} no longer ships ${token}; `
        + 'the embedded Bot provider row names and reaches this product')
    }
  }
  if (botProfile.includes('api.birdcoder.com')) {
    failures.push(`oem identity: ${botProfilePath} still reaches the predecessor API host`)
  }
  const desktopLocalePath = 'apps/desktop/src/locale.ts'
  const desktopLocale = read(root, desktopLocalePath)
  if (!desktopLocale.includes("DESKTOP_SHIPPED_BRAND = 'AI学伴'")) {
    failures.push(`oem identity: ${desktopLocalePath} no longer declares the shipped brand a bare resolution renders`)
  }
  const shippedFallbacks = desktopLocale.match(/brand: string \| BrandDisplayNames = DESKTOP_SHIPPED_BRAND/gu) ?? []
  if (shippedFallbacks.length !== 2) {
    failures.push(`oem identity: ${desktopLocalePath} falls back to the dictionary token in ${String(2 - shippedFallbacks.length)} resolver(s); `
      + 'a surface that forgets the brand prop would render BirdCoder')
  }
  for (const fixture of ['apps/desktop/tests/expected/welcome/en.expected.txt', 'apps/desktop/tests/expected/fatal-dialog-en.txt']) {
    const text = read(root, fixture)
    if (text.includes('BirdCoder')) {
      failures.push(`oem identity: ${fixture} pins the predecessor product name; `
        + 'the shell renders the shipped brand when no profile overrides it')
    }
    if (!text.includes('AI学伴')) {
      failures.push(`oem identity: ${fixture} no longer shows the shipped product name`)
    }
  }
  if (!read(root, 'AGENTS.md').includes('## OEM display copy (merge-stable contract)')) {
    failures.push('oem identity: AGENTS.md no longer states "## OEM display copy (merge-stable contract)"; '
      + 'the merge rule for the product name and positioning was dropped')
  }
}

/**
 * Resolve one URL or bare host to its hostname.
 * @param value - absolute URL, `host`, or the relative marker `/`.
 * @returns the lower-case hostname, or undefined when the value names no host.
 */
function hostOf(value: string): string | undefined {
  const text = value.trim()
  if (text === '' || text === '/') return undefined
  try {
    return new URL(text.includes('://') ? text : `https://${text}`).hostname.toLowerCase()
  } catch {
    return undefined
  }
}

/**
 * Whether one host is the shipped root domain or a derived host of it.
 * @param host - hostname to test.
 * @returns true for `<root>` and `<role>.<root>`.
 */
function onShippedDomain(host: string | undefined): boolean {
  return host !== undefined && (host === SHIPPED_DOMAIN || host.endsWith(`.${SHIPPED_DOMAIN}`))
}

/**
 * Whether one host carries the API role of the brand's domain, never the apex.
 *
 * The root domain serves the product site; the gateway is `api.<root>` and only
 * carries an environment suffix in a non-production tier. A build that points
 * its API base at the apex or at another brand's `api.` host is the confusion
 * this check names.
 * @param host - hostname to test.
 * @returns true for `api.<root>` and `api-<tier>.<root>`.
 */
function isApiHost(host: string | undefined): boolean {
  return host !== undefined && /^api(?:-[a-z]+)?\./u.test(host) && onShippedDomain(host)
}

/**
 * Check the brand domain family, the deployment binding, and the materialized
 * domain surfaces still name this deployment's root domain and API role.
 *
 * Upstream's base domain is another product's, so a merge can quietly restore
 * `birdcoder.com`, a sibling's API host, or an apex-as-API pairing while every
 * identity value survives. The root domain is the product site; the API is
 * always a derived `api[-tier].` host (AGENTS.md, "OEM brand domains").
 * @param root - Repository root.
 * @param failures - Receives every surface that left the family.
 */
function checkBrandDomainFamily(root: string, failures: string[]): void {
  const registryPath = 'etc/brand-domains.json'
  try {
    const registry = JSON.parse(read(root, registryPath)) as { primary?: unknown; bases?: unknown }
    const bases = Array.isArray(registry.bases)
      ? registry.bases.filter((entry): entry is string => typeof entry === 'string')
      : []
    if (registry.primary !== SHIPPED_DOMAIN) {
      failures.push(`oem identity: ${registryPath} primary is ${JSON.stringify(registry.primary ?? null)}; `
        + `the shipped brand answers on ${SHIPPED_DOMAIN} and its own base must lead the family`)
    }
    if (bases[0] !== SHIPPED_DOMAIN) {
      failures.push(`oem identity: ${registryPath} bases do not lead with ${SHIPPED_DOMAIN}; `
        + 'the shipped endpoint must be the application\'s own brand, not another base\'s')
    }
    if (!bases.includes(SHIPPED_DOMAIN)) {
      failures.push(`oem identity: ${registryPath} does not list ${SHIPPED_DOMAIN} among its base domains`)
    }
  } catch {
    failures.push(`oem identity: ${registryPath} is missing or not valid JSON`)
  }

  const brandPath = `brands/${SHIPPED_KEY}.json`
  const brand = read(root, brandPath)
  for (const token of [`https://${SHIPPED_DOMAIN}/privacy`, `https://${SHIPPED_DOMAIN}/terms`,
    `https://docs.${SHIPPED_DOMAIN}`]) {
    if (!brand.includes(token)) {
      failures.push(`oem identity: ${brandPath} no longer links ${token}; the product links must stay on the brand's own root domain`)
    }
  }

  const configPath = 'etc/sdkwork.deployment.config.json'
  try {
    const index = JSON.parse(read(root, configPath)) as {
      environments?: Record<string, { applicationOrigin?: unknown; cloudApiBaseUrl?: unknown }>
    }
    for (const [environment, entry] of Object.entries(index.environments ?? {})) {
      const originHost = typeof entry.applicationOrigin === 'string' ? hostOf(entry.applicationOrigin) : undefined
      const local = originHost === '127.0.0.1' || originHost === 'localhost' || originHost === '::1'
      if (originHost !== undefined && !local && !onShippedDomain(originHost)) {
        failures.push(`oem identity: ${configPath} environments.${environment}.applicationOrigin is ${originHost}; `
          + `the application is served from ${SHIPPED_DOMAIN}`)
      }
      const first = typeof entry.cloudApiBaseUrl === 'string' ? entry.cloudApiBaseUrl.split(';')[0] : undefined
      if (first !== undefined && first.trim() !== '' && !isApiHost(hostOf(first))) {
        failures.push(`oem identity: ${configPath} environments.${environment}.cloudApiBaseUrl leads with ${first}; `
          + `the API base is the derived api[-tier].${SHIPPED_DOMAIN} host, never the root or a sibling's API host`)
      }
    }
  } catch {
    failures.push(`oem identity: ${configPath} is missing or not valid JSON`)
  }

  const bindingPath = 'etc/oem/birdcoder/oem.json'
  try {
    const binding = JSON.parse(read(root, bindingPath)) as {
      brand?: { primaryDomain?: unknown }
      environments?: Record<string, Record<string, unknown>>
    }
    if (binding.brand?.primaryDomain !== SHIPPED_DOMAIN) {
      failures.push(`oem identity: ${bindingPath} brand.primaryDomain is ${JSON.stringify(binding.brand?.primaryDomain ?? null)}; `
        + `the deployment binding must declare the family primary ${SHIPPED_DOMAIN}`)
    }
    for (const [environment, entry] of Object.entries(binding.environments ?? {})) {
      for (const field of ['apiBaseUrl', 'deployBaseUrl', 'iamBaseUrl'] as const) {
        const href = entry[field]
        if (typeof href !== 'string' || href.trim() === '') continue
        if (!isApiHost(hostOf(href))) {
          failures.push(`oem identity: ${bindingPath} environments.${environment}.${field} is ${href}; `
            + `every API, deploy, and IAM origin is a derived api[-tier].${SHIPPED_DOMAIN} host`)
        }
      }
    }
  } catch {
    failures.push(`oem identity: ${bindingPath} is missing or not valid JSON`)
  }

  for (const profile of ['cloud', 'standalone']) {
    for (const environment of ['development', 'test', 'staging', 'demo', 'production']) {
      const path = `etc/topology/${profile}.${environment}.env`
      const text = read(root, path)
      if (text === '') {
        failures.push(`oem identity: ${path} is missing; the materialized domain surfaces are part of the OEM contract`)
        continue
      }
      if (!text.includes(`SDKWORK_OEM_PRIMARY_DOMAIN=${SHIPPED_DOMAIN}`)) {
        failures.push(`oem identity: ${path} no longer carries SDKWORK_OEM_PRIMARY_DOMAIN=${SHIPPED_DOMAIN}; `
          + 're-run materialize-topology-env after the merge')
      }
      for (const line of text.split('\n')) {
        const match = /^SDKWORK_OEM_SURFACE_[A-Z0-9_]+_PRIMARY_DOMAIN=(.*)$/u.exec(line.trim())
        if (match === null) continue
        if (!onShippedDomain(hostOf(match[1] ?? ''))) {
          failures.push(`oem identity: ${path} declares a surface host ${JSON.stringify(match[1] ?? '')} outside ${SHIPPED_DOMAIN}`)
        }
      }
    }
  }

  for (const path of ['apps/desktop/.env.standalone.production', 'apps/desktop/.env.standalone.development',
    'apps/web/.env.cloud.production', 'apps/web/.env.cloud.development']) {
    const text = read(root, path)
    if (!text.includes(`VITE_SDKWORK_PRIMARY_DOMAIN=${SHIPPED_DOMAIN}`)) {
      failures.push(`oem identity: ${path} no longer declares VITE_SDKWORK_PRIMARY_DOMAIN=${SHIPPED_DOMAIN}; `
        + 're-run materialize-client-env after the merge')
    }
    for (const line of text.split('\n')) {
      const match = /^VITE_SDKWORK_BIRDCODER_PLATFORM_API_GATEWAY_HTTP_URL=(.*)$/u.exec(line.trim())
      if (match === null) continue
      if (!isApiHost(hostOf(match[1] ?? ''))) {
        failures.push(`oem identity: ${path} points its gateway at ${JSON.stringify(match[1] ?? '')}; `
          + 'a browser build must reach the brand\'s own api host')
      }
    }
  }

  const hostOemPath = 'packages/host/sdkwork-oem/src/config.ts'
  const hostOem = read(root, hostOemPath)
  for (const token of [
    `DEFAULT_PLATFORM_ORIGIN = 'https://platform.${SHIPPED_DOMAIN}'`,
    `DEFAULT_INFERENCE_ORIGIN = 'https://api.${SHIPPED_DOMAIN}'`,
    `Object.freeze(['https://${SHIPPED_DOMAIN}'])`,
  ]) {
    if (!hostOem.includes(token)) {
      failures.push(`oem identity: ${hostOemPath} no longer ships ${JSON.stringify(token)}; `
        + 'the product site, login, and API hosts are role hosts of the brand root')
    }
  }
  if (!read(root, 'packages/client/ui-primitives/src/client/oem-brand.ts')
    .includes(`DEFAULT_IAM_BASE_URL = 'https://api.${SHIPPED_DOMAIN}'`)) {
    failures.push('oem identity: packages/client/ui-primitives/src/client/oem-brand.ts no longer ships '
      + `https://api.${SHIPPED_DOMAIN} as the IAM app-api origin`)
  }
}

/**
 * Check every store-facing app manifest names this product and launches it on
 * the brand's domain.
 *
 * The manifests are written by the app factory and the publishing console, so a
 * rebrand that touches only the root manifest leaves the other surfaces on the
 * predecessor name — every entry a person can open must carry the brand.
 * @param root - Repository root.
 * @param failures - Receives every manifest field that names another product.
 */
function checkAppManifests(root: string, failures: string[]): void {
  for (const path of APP_MANIFESTS) {
    const text = read(root, path)
    if (text === '') {
      failures.push(`oem identity: ${path} is missing; every published surface carries a store manifest`)
      continue
    }
    let manifest: {
      app?: {
        name?: unknown
        displayName?: unknown
        description?: unknown
        identifiers?: { containerImage?: unknown }
      }
      release?: unknown
      artifacts?: unknown
      environments?: Record<string, { accessUrl?: unknown }>
    }
    try {
      manifest = JSON.parse(text)
    } catch {
      failures.push(`oem identity: ${path} is not valid JSON`)
      continue
    }
    const app = manifest.app ?? {}
    for (const field of ['name', 'displayName'] as const) {
      if (app[field] !== 'AI学伴') {
        failures.push(`oem identity: ${path} app.${field} is ${JSON.stringify(app[field] ?? null)}; `
          + 'every store entry is the product named AI学伴')
      }
    }
    if (!String(app.description ?? '').startsWith('AI学伴')) {
      failures.push(`oem identity: ${path} app.description does not describe AI学伴`)
    }
    // The shipped copy only: `metadata.publishing` is the console link record and
    // legitimately snapshots the remote app's previous name until it is renamed.
    const shippedCopy = JSON.stringify({ release: manifest.release ?? null, artifacts: manifest.artifacts ?? null })
    if (/BirdCoder|Birdcoder/u.test(shippedCopy)) {
      failures.push(`oem identity: ${path} still carries the predecessor product name in its release notes or artifact labels`)
    }
    const image = String(app.identifiers?.containerImage ?? '')
    if (/(?:^|\/)sdkwork-birdcoder(?:$|[^0-9])/u.test(image)) {
      failures.push(`oem identity: ${path} containerImage is ${JSON.stringify(image)}; `
        + 'the image names the declared application code, never the retired single slug')
    }
    for (const [environment, entry] of Object.entries(manifest.environments ?? {})) {
      const url = entry.accessUrl
      if (typeof url !== 'string' || url.trim() === '') continue
      if (!onShippedDomain(hostOf(url))) {
        failures.push(`oem identity: ${path} environments.${environment}.accessUrl is ${url}; `
          + `a store entry opens the application on ${SHIPPED_DOMAIN}`)
      }
    }
  }
}

/**
 * Check the merge instructions still point at this inventory and gate.
 * @param root - Repository root.
 * @param failures - Receives every missing contract statement.
 */
function checkMergeInstructions(root: string, failures: string[]): void {
  const agents = read(root, 'AGENTS.md')
  for (const token of [`brands/${SHIPPED_KEY}.json`, 'verify-oem-identity', 'brands/README.md', '帮助大学生成长与实现梦想']) {
    if (!agents.includes(token)) failures.push(`oem identity: AGENTS.md no longer states ${JSON.stringify(token)}; the merge standing order is gone`)
  }
  const brands = read(root, 'brands/README.md')
  for (const token of ['## OEM-owned surfaces', 'pnpm run verify-oem-identity']) {
    if (!brands.includes(token)) failures.push(`oem identity: brands/README.md no longer states ${JSON.stringify(token)}`)
  }
  const sync = read(root, 'FORK_SYNC.md')
  for (const token of ['OEM-owned surface', 'verify-oem-identity', 'ui.sceneSwitcher', 'ui.appStore', 'brand.icon']) {
    if (!sync.includes(token)) failures.push(`oem identity: FORK_SYNC.md no longer states ${JSON.stringify(token)}; the sync playbook lost the OEM merge rule`)
  }
}

/**
 * Verify the OEM brand contract that an upstream merge must preserve.
 * @param root - Repository root; defaults to the checkout holding this script.
 * @returns Every failed surface, and how many files were read.
 */
export function verifyOemIdentity(root: string = resolve(dirname(fileURLToPath(import.meta.url)), '..')): OemIdentityReport {
  const failures: string[] = []
  const shipped = manifest(root, SHIPPED_KEY, failures)
  const other = manifest(root, OTHER_KEY, failures)
  checkShipped(shipped, failures)
  checkSecondBrand(shipped, other, failures)
  checkBrandPorts(root, failures)
  checkDerivation(root, failures)
  checkContainerArtifacts(root, failures)
  checkPackagingApplicationIdentity(root, failures)
  checkBrandDerivedSurfaces(root, shipped, failures)
  checkApplicationIdentity(root, failures)
  checkShell(root, shipped, failures)
  checkDevelopmentLane(root, failures)
  checkIamCallback(root, shipped, failures)
  checkUninstaller(root, failures)
  checkHomeIsolation(shipped, failures)
  checkProductChrome(root, failures)
  checkStartupIcon(root, failures)
  checkDisplayCopy(root, failures)
  checkBrandDomainFamily(root, failures)
  checkAppManifests(root, failures)
  checkMergeInstructions(root, failures)
  return { failures, checked: OEM_OWNED_FILES.length }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = verifyOemIdentity()
  for (const failure of report.failures) console.error(failure)
  if (report.failures.length > 0) {
    console.error(`OEM identity: ${String(report.failures.length)} surface(s) no longer match. `
      + 'Resolve them against brands/README.md ("OEM-owned surfaces") before anchoring an upstream sync.')
    process.exitCode = 1
  }
  else console.log(`OEM identity: ${SHIPPED_KEY} brand intact across ${String(report.checked)} owned surfaces.`)
}
