# 品牌清单（OEM）

[English](README.md) | 中文

每个应用品牌一份 JSON 文件。品牌是一个已安装应用的完整身份：它拥有的 Harness home、Electron 产品名、回环 Web 端口、URL scheme、桌面命令、更新缓存目录与产物命名。由本仓库构建的两个品牌之所以能并排安装、运行、更新和卸载，正是因为上述值无一共用。

`aidaxuesheng.json` 是出厂品牌：即各语言都显示为 **AI学伴** 的应用，拥有独立的 home（`~/.aidaxuesheng`）、应用标识、`aidaxuesheng` scheme 与命令、端口块与发布仓库，并由 `aidaxuesheng.oem.json` 固定随包发布的 aidaxuesheng.com 部署 profile。`birdcoder.json` 与 `birdcoder.oem.json` 仍是本仓库可以打包的第二个品牌。两者不共用任何已安装身份。下面的 [OEM 自有内容清单](#oem-owned-surfaces) 列出每次 upstream 合并必须保留的每个文件，`pnpm run verify-oem-identity` 会在每次合并后校验它。

## 文件

| 文件 | 归属 | 用途 |
|---|---|---|
| `brands/<key>.json` | 本仓库 | 一个品牌的构建期来源 |
| `brands/<key>.oem.json` | 部署方 | 打包为 `resources/oem.json` 的 OEM profile；出厂品牌随包提供 aidaxuesheng.com profile，其他品牌也必须提供，因为共享默认值写的是出厂品牌的显示名与 IAM 回调 scheme |
| `resources/brand.json`（打包应用内） | 打包 | 所选清单的运行时副本 |
| `resources/oem.json`（打包应用内） | 打包 | 存在 `<key>.oem.json` 时的运行时副本 |

## 选择品牌

优先级从高到低：

1. `DSH_BRAND_CONFIG=/abs/path/brand.json` —— 显式清单，适用于把品牌文件放在别处的打包通道。
2. `DSH_BRAND=<key>` —— `brands/<key>.json`。
3. `aidaxuesheng` —— 出厂品牌。

打包沿用同一优先级，把所选文件写成 `resources/brand.json`，并在 `<key>.oem.json` 存在时把它复制为 `oem.json`。运行时外壳读取 `resources/brand.json`；源码检出（`pnpm dev:desktop`）则读取 `brands/<key>.json`。

<a id="fields"></a>

## 字段

| 字段 | 含义 | 示例 |
|---|---|---|
| `key` | 小写品牌键；决定文件名并出现在日志中 | `aidaxuesheng` |
| `displayName` | 与语言无关的产品名回退值 | `AI学伴` |
| `displayNames` | 各发行语言（`en`、`zh-CN`、`ja`、`es`、`fr`、`de`、`ru`、`pt`）及 `default` 对应的已安装应用显示名；仅用于显示，不作为标识或路径。未声明的语言回退到 `default`，再回退到 `displayName` | `AI学伴` |
| `companyName` | 打包元数据中的厂商名 | `SDKWork` |
| `home.dirName` | 用户主目录下的 Harness home 目录名；带点且小写，避免在大小写不敏感的文件系统上互相冲突 | `.aidaxuesheng` |
| `desktop.appId` | 反向域名标识；拥有 Windows 安装器 GUID，因而决定下一次安装要升级的目录、卸载登记与 macOS bundle id | `com.aidaxuesheng.app` |
| `desktop.releaseRepository` | 发布该品牌 Release 的 GitHub `owner/repo`；打包后的更新器从它读取 `latest.yml` | `sdkwork-ai/sdkwork-aidaxuesheng` |
| `desktop.productName` | Electron 产品名；决定 userData、单实例锁与日志目录 | `aidaxuesheng` |
| `desktop.executableName` | 已安装的可执行文件名与 macOS `MacOS/<name>` | `aidaxuesheng` |
| `desktop.protocol` | 外壳注册的自定义 URL scheme | `aidaxuesheng` |
| `desktop.commandName` | 桌面命令、启动脚本文件名与归属回执前缀 | `aidaxuesheng` |
| `desktop.registryKey` | Windows PATH 归属键与互斥体名 | `AiDaXueSheng` |
| `desktop.updaterCacheDirName` | electron-updater 缓存目录 | `aidaxuesheng-updater` |
| `desktop.artifactPrefix` | `-<version>-<os>-<arch>` 之前的产物前缀 | `aidaxuesheng` |
| `desktop.webPort` | 品牌九个回环端口中的第一个；打包外壳使用它，源码通道与其调试端口使用其余八个 | `19400` |

`parseBrandManifest` 拒绝畸形取值与上游身份（`~/.dsh`、`DeepSeek Harness`、scheme 与命令 `dsh`、`com.deepseek.harness`）。拼写错误会让构建失败，而不是静默地把一个应用的数据拆到两个 home。`desktop.webPort` 接受 1024 到 65527，因为整个[端口块](#ports)都必须可用；取值不给端口块留空间的属于构建错误，而不是让某条通道落到被截断的端口上。

`displayNames` 决定用户安装后看到的名字：打包把它写进 Windows 快捷方式与卸载项、DMG 标题、macOS bundle 名、Linux 桌面项里每个 `Name[<lang>]` 以及安装器自身文案；外壳则用它渲染"关于"面板、应用菜单、托盘提示和欢迎窗口。`desktop.productName` 绝不会跟随它——那个值是身份标识，Electron 从它派生 `userData`、单实例锁、日志目录与更新缓存，因此翻译后的名字不能出现在那里。

出厂品牌名称是 `AI学伴`——先 `AI` 后 `学伴`——八种语言一致，且所有面向用户的表面都必须显示它（AGENTS.md，`Application brand name and installed identity`）。它只是显示文案：周边的已安装身份（`productName`、可执行名、scheme、命令、home、应用标识、产物前缀）保持 ASCII `aidaxuesheng`，因此改显示名永远不会搬动已安装用户的数据或注册项。

`desktop.appId` 是"已安装身份"而不是标签：electron-builder 对它求哈希得到 NSIS GUID，而该 GUID 正是下一个安装器读取的 `Software\<GUID>\InstallLocation` 记录的键。因此共享同一个 app id 的两个产品无法并排安装——第二个安装器会把第一个产品的目录当成自己的上一版安装，原地升级并接管它的卸载登记。打包从本清单取该标识；若 `DSH_DESKTOP_APP_ID` 指向本仓库发布的其他品牌或上游应用，打包会同时报出两个身份并失败，而不会覆盖那个产品。该变量要么不设，要么重复所选品牌的值。

`desktop.releaseRepository` 是更新身份：打包后的 `app-update.yml` 指向它，electron-updater 从它下载 `latest.yml`，而一个仓库只有一个 `latest` 指针。因此共享同一个仓库的两个品牌共享同一条更新流——任一产品的新版本都会被推送给两者，安装后即替换另一个产品。打包从本清单读取该仓库，拒绝在别的仓库里构建该品牌，并在产物上回读确认更新配置指向本仓库；OEM 构建不会再拿到它 fork 来源产品的 Release。

`desktop.protocol` 同时承载 SDKWork IAM 浏览器登录回调：更换该 scheme 的 OEM 品牌必须在其 OEM profile 中把 `sdkwork.iamRedirectUri` 设为 `<scheme>://auth/callback`（见[OEM profile](../packages/host/sdkwork-oem/README.zh.md)），因为打包外壳只能接收操作系统已登记 scheme 的 URL。OAuth 客户端 id 默认取同一个 scheme，因此租户为每个安装品牌注册各自的公共客户端，不会复用其他品牌的。

<a id="ports"></a>

## 端口

回环端口和 home 一样按品牌配置。一个品牌从 `desktop.webPort` 起拥有九个连续端口，因此两个已安装应用、它们的两个源码通道以及每条通道的调试端口都不会争用同一个监听端口或调试端口：

| 偏移 | 归属 | 出厂品牌（`aidaxuesheng`） | 第二个品牌（`birdcoder`） |
|---|---|---|---|
| `+0` | 已安装外壳的 Web 应用 | `19400` | `19387` |
| `+1` | `pnpm dev:desktop` 的 Web 应用 | `19401` | `19388` |
| `+2` | `pnpm dev:desktop:online` 的 Web 应用 | `19402` | `19389` |
| `+3`-`+5` | `dev:desktop` 的 Main、Renderer 与 Host inspector | `19403`-`19405` | `19390`-`19392` |
| `+6`-`+8` | `dev:desktop:online` 的 Main、Renderer 与 Host inspector | `19406`-`19408` | `19393`-`19395` |

因此两个品牌的首端口至少相差九个端口。这不靠评审记住：`brandPortCollisions` 读取 `brands/` 下的每份清单，端口块重叠时打包直接失败；`verify-oem-identity` 在上游同步时以冲突的一对品牌与两段范围报错；`apps/desktop/tests/development-identity.spec.ts` 锁定出厂端口集合。只有当某次启动显式指定端口时，通道才会离开自己的端口块：`DSH_DESKTOP_HOST_WEB_PORT`、`DSH_DESKTOP_MAIN_INSPECT_PORT`、`DSH_DESKTOP_RENDERER_DEBUG_PORT` 与 `DSH_DESKTOP_HOST_INSPECT_PORT`。

仍然运行上游未改动开发启动器的检出保留上游的固定端口；本端口块描述的是本仓库的清单与启动器，也正是门禁能够证明的部分。

## Harness home

启动器在任何插件挂载之前解析 home，并把它导出为 `DSH_HOME`——所有使用方本就读取该变量：

1. 显式 `DSH_HOME` —— 测试、CI、便携安装。
2. `~/<home.dirName>` —— 品牌自己的 home，不存在时新建。

任何品牌都不读取、移动、联接或写入上游 `~/.dsh`，`parseBrandManifest` 也拒绝把它作为 `home.dirName`：导入其他产品的凭据与会话，比从空目录开始更糟，而共用目录会让已安装的 DeepSeek Harness，或两个已安装品牌，读到同一个 home。因此品牌 home 从空目录开始，只保存本品牌创建的内容。裸 Electron 导入（单元测试、误跑的 `electron .`）不应用任何 home，npm CLI 的 `~/.dsh` 默认值仍然支配该进程。

随包提供的 `resources/oem.json` 只有在 home 中没有自己的 `oem.json` 时才成为默认 `DSH_OEM_CONFIG`，因此部署方可以只读地提供端点，用户仍可在 `~/.<brand>/oem.json` 中覆盖。

打包应用会把 home 作为 `DSH_HOME` 导出给每个子进程，因此从某个品牌启动的终端会携带该品牌的 home。开发启动器因此拒绝由其他品牌（或上游 `~/.dsh`）拥有的继承 `DSH_HOME`，改用 `apps/desktop/.desktop-build/` 下自己的状态根并报告被拒绝的路径；其他显式 `DSH_HOME` 仍会替换通道的 home。

## 新增品牌

1. 把 `brands/aidaxuesheng.json` 复制为 `brands/<key>.json`，修改 `key`、`displayName`、`companyName`、`home.dirName` 与每个 `desktop` 值；新品牌的 [`desktop.webPort`](#ports) 端口块必须与既有每个品牌至少相差九个端口，并须给它自己的 [`desktop.releaseRepository`](#fields)——即将发布其 Release 的仓库。
2. 替换该品牌的构建期位图：`build/icon.{ico,icns,png}`、`resources/icon{,-windows,-macos}.png`、安装器品牌图（`pnpm --dir apps/desktop run generate-icons` 与 `generate-installer-brand` 重新生成出厂那一套），以及欢迎页标识。运行时从不替换图片。
3. 用 `DSH_BRAND=<key>`（以及通道需要的 `DSH_DESKTOP_UNSIGNED` 与签名变量）通过 `package:*` 脚本构建。不要设置 `DSH_DESKTOP_APP_ID`：身份由清单提供，指向其他品牌的值会让打包失败。
4. 校验：`pnpm exec vitest run apps/desktop/tests/brand-manifest.spec.ts apps/desktop/tests/brand-home.spec.ts apps/desktop/tests/desktop-application-identity.spec.ts`，然后并排安装两个品牌，确认两个 home（`~/.aidaxuesheng`、`~/.<key>`）、两个 userData 目录、两个 URL scheme、两个命令与两段互不重叠的端口块——在一个品牌运行时启动另一个，正是这套清单要避免的冲突。

<a id="oem-owned-surfaces"></a>

## OEM 自有内容清单

以下内容属于 OEM：上游拥有的是周围的代码，本仓库拥有让交付应用成为 **AI学伴**、并以 `aidaxuesheng` 安装的品牌值、名称、路径与流程。upstream 合并取上游的结构、保留这些值；`pnpm run verify-oem-identity` 会指出失配的具体面，因此合并无法悄悄回退其中任何一项。本仓库遵循的平台级规则——品牌声明与校验、每个发布文件上的产物前缀、可并列安装的身份，以及发布品牌构建必须提供的验证——的规范文本位于 `../sdkwork-specs/OEM_BRANDING_SPEC.md`。

| 面 | OEM 内容 | 合并规则 |
|---|---|---|
| `brands/<key>.json` | 两个已安装品牌不得共用的全部身份值：app id、发布仓库、产品名、可执行名、URL scheme、命令、Windows PATH 键、更新缓存、产物前缀、九端口回环块、home 目录 | 保留两份清单，保持端口块互不重叠，并给每个品牌各自的发布仓库；上游没有等价身份可取代 |
| `apps/desktop/scripts/brand-manifest.mjs` + `.d.mts` | 清单加载与校验、`DEFAULT_BRAND_KEY`、`BRAND_PORT_BLOCK`、`brandPortCollisions`、拒绝上游身份 | 保留本分支实现；清单结构变化属于产品变更，不是同步 |
| `apps/desktop/package.json`（`productName`） | Electron 应用名，决定 userData、日志、单实例锁与 Windows 安装目录 | 保持 `aidaxuesheng`；打包配置会拒绝与出厂品牌不一致的取值 |
| `apps/desktop/scripts/electron-builder-config.mjs` | `productName`、`extraMetadata.productName`、`executableName`、`artifactName`、protocols、app id 回退、更新缓存目录、`resources/brand.json`、端口块冲突拒绝，以及由 `displayNames` 派生的全部可见名称覆盖：`nsis.shortcutName`、`nsis.uninstallDisplayName`、`dmg.title`、macOS `CFBundleDisplayName` / `CFBundleName` / 麦克风用途说明、`linux.desktop` 的 `Name` 与 `Name[<lang>]`、版权行，以及逐语言安装器文案 | 保留每个品牌派生字段，同时接纳上游新增的打包字段；丢掉可见名称覆盖会让已安装的快捷方式、开始菜单、控制面板行、DMG 卷名与 macOS 应用名重新退回 ASCII 身份 |
| `apps/desktop/cli/aidaxuesheng` + `aidaxuesheng.cmd` | 已安装启动器模板（`@BRAND_HOME@`、可执行名、命令名） | 保留这两个启动器；上游的 `dsh` 启动器属于另一个应用 |
| `apps/desktop/scripts/dev.ts` + `apps/desktop/scripts/development-identity.ts` | 源码通道的 Web 与 inspector 端口（取自品牌端口块）以及对其他品牌导出到环境中的继承 `DSH_HOME` 的拒绝 | 保留该派生；写死的通道或 inspector 端口、被接管的 home 属于合并缺陷 |
| `apps/desktop/src/brand.ts` | 解析本次启动的品牌、拥有 `~/.<home.dirName>`、导出 `DSH_HOME`，并把品牌 Web 端口交给 Host；任何品牌都不读取、重命名或写入 `~/.dsh` | 保留该模块及其隔离分支；把它重新落到上游的启动流程改动上 |
| `apps/desktop/src/main.ts` | 注册 `brand.desktop.protocol`、用 OEM 品牌命名关于面板、应用品牌窗口图标与托盘身份，并把 `desktop.webPort` 传给 Desktop Host | 在上游重构后的 `main.ts` 中保留这些调用点 |
| `apps/desktop/src/locale.ts` 命令文案 | `cliCommand*` 文案写出出厂 `aidaxuesheng` 命令与终端调用方式 | 保留出厂命令拼写；其他品牌构建需重新拼写 |
| `apps/desktop/src/command-*.ts` + `scripts/command-path.ps1` | 命令归属回执、Windows PATH 键与互斥体名，全部来自清单 | 保留清单派生名，绝不写死品牌 |
| `apps/desktop/installer/*` + `scripts/installer.nsh` + `scripts/installer-locales.mjs` | 安装器位图与文案、路径行、运行/启动检查、删除目标；卸载只清理 `%APPDATA%<productName>`；每种语言的资源用 `{brand}` 拼写品牌，渲染器为每种语言产出安装器标题与品牌文字读取的 `INSTALLER_APP_NAME` | 保留本分支安装器文件、`{brand}` 记号与 `INSTALLER_APP_NAME` 产出，并按语义合并上游的 NSIS 修复 |
| 产物命名派生：`package-target.ts`、`package-macos.ts`、`prepare-cli.ts`、`smoke-packaged-runtime.ts`、`desktop-upload-plan.ts`、`desktop-build-version-discovery.ts`、`retain-desktop-ci.ts`、`scripts/release/assemble-github-release.ts`、`scripts/release/container-artifacts.ts` | 每个产出、上传、留存的文件名都以所选品牌的 `artifactPrefix` 开头：Desktop 安装包（`<prefix>-<version>-<os>-<arch>`）、容器部署包（`<prefix>-container-<version>.tar.gz`）、每个已保存镜像归档（`<prefix>-container-image-<version>-linux-<arch>.tar.gz`），以及引用它们的 Actions artifact 与指南命令 | 保留派生，并把容器名称留在唯一归属 `container-artifacts.ts`；任一通道、工作流或指南出现所选 `artifactPrefix` 之外的字面前缀（上游或已退役品牌的前缀）即属合并缺陷 |
| `.github/workflows/container-release.yml` + `scripts/release/pack-container.ts` + `scripts/release/verify-container.ts` + `INSTALL*.md` + `docs/user/guide/deployment*.md` | 容器发布资产名：工作流在 `resolve` 作业中解析 `desktop.artifactPrefix`，打包脚本与汇总器据此派生，校验门禁断言工作流与指南仍在使用它 | 保留派生；Compose 与 Kubernetes 内的镜像引用是部署身份而非发布资产名，保持其应用名 |
| `packages/host/sdkwork-oem` | OEM profile schema、出厂显示品牌、`ui.sceneSwitcher` / `ui.skillTags` 产品外观默认值、`ui.appStore` / `ui.templateLibrary` / `ui.demandHall` 出厂可见性默认值、IAM 回调默认值（scheme 即品牌 protocol） | 保留 profile 契约；回调 scheme 必须跟随 `desktop.protocol`；五个界面字段默认全部为 `false`，因此出厂构建既不挂载场景外观，也不在侧栏显示商店行 |
| `packages/client/ui-primitives/src/client/oem-brand.ts` | 同一 IAM 回调的浏览器兜底，以及每个客户端门禁与侧栏默认值使用的 `readOemSceneSwitcher` / `readOemSkillTags` / `readOemAppStore` / `readOemTemplateLibrary` / `readOemDemandHall` 读取器 | 两处默认值必须同步；客户端只能通过这些读取器读取界面开关 |
| `packages/client/ui-sdkwork-app-modes` | 只有在 OEM 开关允许时才注册场景胶囊座位、两个技能标签条座位、提交观察者与通用设置中的场景切换行 | 保留 `readOemSceneSwitcher` / `readOemSkillTags` 门禁；无条件注册属于合并缺陷 |
| `packages/client/ui-sdkwork-skills` | `ui.skillTags` 关闭时技能页不显示标签条总开关；逐技能的推荐开关保留 | 只在标签条总开关上保留 `readOemSkillTags` 门禁 |
| `packages/client/ui-sdkwork-about` + `packages/client/ui-primitives/src/client/oem-brand.ts` | 产品自身的分语言定位语（`hero.tagline`）、厂商兜底（`SDKWork`）、随包产品标识（品牌产品标识 `aidaxuesheng`，可被 OEM 配置的 `brand.productKey` 覆盖）以及随包产品链接 | 保留随包文案与 `readOemBrandTagline` / `readOemCompanyName` 覆盖；合并若恢复参考产品的口号、产品标识、厂商或链接，就是 AGENTS.md「OEM 显示文案」所说的文案缺陷 |
| `apps/web/scripts/build-brand.ts` + `apps/web/vite.config.ts` | Web 构建的默认品牌选择，以及启动页与 locale 注册表读取的 `__DSH_APP_NAMES__` 分语言名称投影 | 保留随包默认值与注入；只写文档却不真正发布的投影会让所有表面回落到同一个字面名称 |
| `crates/sdkwork-birdcoder2-installation-service`（`InstallationProductProfile`） | 已连接安装实例在关于页展示的产品切片：显示名、厂商、应用代码、图标与链接 | 保留本部署的事实；上游档案写的是另一个产品，并会覆盖关于页头部字典名称 |
| `etc/brand-domains.json` + `etc/oem/<key>/oem.json` + `etc/sdkwork.deployment.config.json` + `specs/topology.spec.json` | 根域 `aidaxuesheng.com` 及其角色主机：域名族 `primary` 与首位基础域、绑定的 `brand.primaryDomain` 与各层级 `api[-tier].aidaxuesheng.com` origin、部署索引的应用 origin 与首位 API 基础域、拓扑公开主机族 | 保持品牌根域在前、API 为派生的 `api[-tier].` 主机；上游基础域、把根域当 API，或别家品牌的 `api.` 主机，就是 AGENTS.md「OEM brand domains」所述的域名缺陷 |
| `etc/topology/*.env` + `apps/**/.env.*` + `apps/*/env/*.json` | 生成物：`SDKWORK_OEM_PRIMARY_DOMAIN`、逐表面主域、`VITE_SDKWORK_PRIMARY_DOMAIN`，以及每个浏览器构建的网关 | 绝不对这些文件做合并或手改；重跑 `materialize-topology-env` 与 `workflow:materialize-client-env`，两者的 `--check` 就是证据 |
| `agent.app.config.json` + `apps/<surface>/agent.app.config.json` | 每个已发布商店条目：`app.name`/`displayName`/`description`、发布说明文案、产物标签，以及启动用的 `environments.*.accessUrl` | 每个表面都必须命名为 AI学伴 并从品牌入口启动；只改根清单会让兄弟条目继续挂着前代产品 |
| `packages/llm/llm-pi-ai/src/relay.ts` + `apps/desktop/src/openmausbot/profile.ts` + `apps/desktop/installer/installer-product-name.h` + `website/.vitepress/config.ts` | 字典之外的随包默认值：模型页中转提供方卡片、内嵌 Bot 提供方行（名称、中转主机、home）、原生安装器编译期产品名、文档站标题 | 各自保留品牌；生成的安装器头文件与路由/品牌键保持技术标识 |
| `ui-sdkwork-deploy` / `ui-sdkwork-knowledge` 运行时消息、`ui-sdkwork-skills` 抑制文案、`ui-sdkwork-apikey` 内嵌控制台行 | 无法使用字典 token 的文案：必须读取页面品牌或插值 `{{platformName}}` | 保留读取/插值；硬编码产品名会绕过替换，跨过每一次改名继续存在 |
| `apps/desktop/src/locale.ts` + `apps/desktop/tests/expected/**` | 桌面文案解析器的随包品牌兜底，以及证明它的快照：不传品牌时渲染产品名，token 只留在字典里 | 保留随包品牌兜底，改名后重录快照；快照里钉着 `BirdCoder` 意味着某个不传品牌的表面会显示前代产品 |
| `packages/client/ui-sdkwork-sidebar` | 侧栏布局偏好通过 `shippedHiddenEntryIds()` 出厂隐藏 `sdkwork-appstore`、`sdkwork-template-library`、`sdkwork-demand-hall` 三行；它分别保存用户显式隐藏与显式显示的 id，因此设置 → 侧栏里的开关始终有效 | 保留三组 id/读取器映射与显式显示列表；合并丢掉任一项都会让商店行重新出现在出厂侧栏，或把用户已打开的行重新隐藏 |
| 启动图标：`apps/desktop/src/app-icon.ts`、`apps/desktop/src/main.ts`、`apps/desktop/src/welcome-window.ts`、`apps/desktop/build/icon.{png,ico,icns}`、`apps/desktop/resources/icon*.png`、`resources/tray-windows.ico`、`renderer/assets/welcome-bird.png`、`renderer/assets/welcome-bird-2x.png`、`apps/desktop/scripts/electron-builder-config.mjs` | 每个启动表面显示的 AI学伴 吉祥物：Dock 图像、Windows 任务栏身份、欢迎窗口与主窗口、托盘、安装器与各打包目标 | 保留规范位图与每个接线点；任何 profile 或品牌字段都不得选择另一张图片（`brand.icon` / `ui.icon` 会被拒绝），合并丢掉 `resolveApplicationIcon` / `resolveWindowIcon` 或打包器的 `brandIcon(...)` 条目即属缺陷 |
| `packages/client/ui-sdkwork-appstore` | 应用商店的模式栏入口、键控页面、侧栏快捷入口与 SDKWork 宿主适配器全部挂载，保证侧栏行与设置开关可达 | 保持插件挂载；隐藏默认值属于侧栏偏好，不属于插件 |
| `packages/client/ui-sdkwork-template-library` | 模板库的快捷入口、键控页面与 SDKWork 宿主适配器全部挂载，保证侧栏行与设置开关可达 | 保持插件挂载；隐藏默认值属于侧栏偏好，不属于插件 |
| `packages/client/ui-sdkwork-demand-hall` | 需求大厅的快捷入口、键控页面、SDKWork 宿主适配器与需求转项目端口全部挂载，保证侧栏行与设置开关可达 | 保持插件挂载；隐藏默认值属于侧栏偏好，不属于插件 |
| 文档与门禁：`AGENTS.md` 的 OEM 小节、本页、`FORK_SYNC.md`、`INSTALL*.md`、`docs/user/guide/desktop*.md`、`apps/desktop/README*.md` | 其中描述的身份、路径、命令、产物名与合并规则 | 保留 OEM 陈述，把上游新增叙述合并进来 |
| 测试与快照：`apps/desktop/tests/*brand*`、`*identity*`、`*packaging*`、`*publication*`、`expected/*` | 锁定 OEM 取值的断言与 fixture | 保留 OEM 期望；仅当契约本身变化时才刷新快照 |

合并规则：

- 按文件逐个解决，绝不按整树处理：禁止 `git checkout --ours .`、`--theirs .`、`-X ours`、`-X theirs`，也禁止删除文件来掩盖冲突。
- 当上游重写了本分支拥有的文件时，取上游的结构并重新落上表中列出的 OEM 字段；丢失字段的文件属于合并缺陷，不是解决结果。
- 当上游重新引入固定端口时，把品牌端口块派生重新落回去：`apps/desktop/scripts/dev.ts` 里若仍以 `19388`、`19389`、`9222`、`9229` 或 `9230` 作为默认值，即使其他 OEM 取值都在，也属于合并缺陷。
- 合并后无条件挂载英雄区场景胶囊或输入框下方技能标签条，属于同一类缺陷：出厂配置通过 `ui.sceneSwitcher` / `ui.skillTags` 隐藏两者，门禁消失时 `verify-oem-identity` 会失败。
- 合并把启动图标接线换成 Electron 默认值，或 OEM 配置试图选择另一张图片，同样属于合并/产品缺陷：启动图标是构建期身份，`verify-oem-identity` 会校验规范位图以及每个显示它的启动表面。
- 合并后只在 OEM 开关开启时才注册应用商店、模板库或需求大厅，同样属于合并缺陷：插件必须保持挂载，设置 → 侧栏才能提供它们的开关，隐藏默认值由 `ui-sdkwork-sidebar` 的出厂隐藏映射负责。合并删除插件、从 `shippedHiddenEntryIds()` 里丢掉某个 id，或把「隐藏」硬编码到偏好之外，即属合并缺陷。
- 想突出某个商店界面的 OEM 部署在 `oem.json` 中把对应字段设为 `true`，让该行默认可见；用户自己的开关仍然优先。绝不把可见性决策挪进插件或组合。
- 在执行 `scripts/sync-upstream.sh anchor` 之前跑下面的校验；同步脚本的 `verify` 步骤会调用同一门禁。
- 只有契约本身变化时才更新快照与 fixture；绝不为把红色的 OEM 检查变绿而重新生成。

每次 upstream 合并后重新校验：

```sh
pnpm run verify-oem-identity
pnpm exec vitest run apps/desktop/tests/brand-manifest.spec.ts apps/desktop/tests/brand-home.spec.ts \
  apps/desktop/tests/brand-host-port.spec.ts apps/desktop/tests/development-identity.spec.ts \
  apps/desktop/tests/desktop-application-identity.spec.ts apps/desktop/tests/installer-packaging.spec.ts \
  apps/desktop/tests/installer-locales.spec.ts \
  packages/host/sdkwork-oem packages/client/ui-primitives/tests/oem-brand.client.spec.tsx \
  packages/client/ui-sdkwork-app-modes/tests/apply.client.spec.ts \
  packages/client/ui-sdkwork-skills/tests/skills-section.client.spec.tsx \
  packages/client/ui-sdkwork-sidebar/tests/layout.client.spec.ts \
  packages/client/ui-sdkwork-appstore/tests/apply.client.spec.ts \
  packages/client/ui-sdkwork-template-library/tests/apply.client.spec.ts \
  packages/client/ui-sdkwork-demand-hall/tests/apply.client.spec.ts \
  scripts/verify-oem-identity.spec.ts
```

## 隔离不变量

`apps/desktop/tests/brand-side-by-side.spec.ts` 是「不得共享任何取值」的权威定义，它检查 `brands/` 下的每个清单，而不是人工挑出的一对。以下是新品牌绝不能继承的取值与机制：

| 必须按品牌隔离的内容 | 归属字段 | 共享后的后果 |
|---|---|---|
| Harness home（`~/.<home.dirName>`） | `home.dirName` | 会话、凭据、插件与工作区会跨品牌互相读取 |
| Electron 产品名 | `desktop.productName` | userData、日志、Chromium 单实例锁：启动一个会把另一个退出 |
| 安装器身份 | `desktop.appId` | 第二个安装器会就地升级第一个，并接管它的卸载登记 |
| 更新仓库 | `desktop.releaseRepository` | 只有一个 `latest` 指针：每个品牌都会被推送对方的版本 |
| Deploy 更新流 | `DSH_DESKTOP_AUTO_UPDATE_BRAND` | 后果同上，只是发生在 Deploy 渠道而不是 GitHub |
| 回环端口块 | `desktop.webPort`（+0…+8） | 第二个启动以 `EADDRINUSE` 失败，或两个调试器相撞 |
| URL scheme | `desktop.protocol`（以及 `appId`） | 两个品牌互相替换对方的处理器与 IAM 回调 |
| 桌面命令 | `desktop.commandName` | 两个品牌互相占用对方的 shell 命令 |
| Windows PATH 键与互斥量 | `desktop.registryKey` | 两个品牌互相改写对方的 PATH 归属 |
| 更新缓存 | `desktop.updaterCacheDirName` | 一个品牌会安装另一个品牌下载的更新 |

Deploy 流在打包期按品牌取值：`electron-builder-config.mjs` 为除出厂品牌外的每个品牌导出 `DSH_DESKTOP_AUTO_UPDATE_BRAND=<brand.key>`，因此出厂品牌继续使用其已发布客户端跟踪的 `dsh-desk` 流，其余品牌在 `dsh-desk/<key>` 下解析。显式设置 `DSH_DESKTOP_AUTO_UPDATE_BRAND` 仍然优先，用于验收构建。

Windows 卸载器的命令键由品牌派生，绝不继承：`uninstall.nsh` 保留上游的 `!define /ifndef` 兜底值（`Software\DeepSeekHarness\Command`、`Software\Classes\dsh`），它们指向另一个应用，因此 `installBrandCommandDefines` 在每个打包通道上都会先定义所选品牌的归属键、协议键、命令名与互斥量。

两个品牌可以共享显示文案：`displayName`、`displayNames`、`companyName` 与 `links` 属于呈现而非身份，`birdcoder` 也保留自己的显示名。但上表中的任何取值都不得共享。

## 尚未按品牌配置

- `apps/desktop/src/locale.ts` 中的桌面命令管理文案仍写的是出厂 `aidaxuesheng` 命令，构建其他品牌时必须重新拼写这些字符串。
- 图标与产物美术由 AI学伴 的规范位图生成。
- `desktop.executableName` 决定已安装的二进制名；OEM 构建必须提供同名二进制，electron-builder 由同一字段派生它。
- `apps/desktop/scripts/electron-builder-config.mjs` 仍有少量构建期字符串是字面值而非由清单派生：Linux 的 `vendor` 与 `maintainer`，以及 `deb`/`rpm` 包名。它们出现在包元数据而非已安装身份中，因此不影响并行安装；通过 Linux 包仓库发布的品牌必须重新拼写它们。
- `companyName` 有校验但尚无消费方：electron-builder 的 author 与 copyright 字段并不读取它。
- 内嵌 Bot 应用按应用保留一个数据目录（打包构建为 `~/.openmausbot`，源码通道各自私有），而不是按品牌。因此两个已安装品牌会看到相同的机器人；那是内嵌应用自己的工作区，不持有任一品牌的凭据。
