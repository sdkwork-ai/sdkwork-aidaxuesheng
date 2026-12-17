# AI学伴 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本。

## 0.3.0-rc.3（2026-12-17）

本版把 `sdkwork-ai/sdkwork-birdcoder2` 的 **0.3.0-rc.3 发布工作线**以真实 merge commit（`--no-ff`，非 squash、非 rebase，上游提交记录、commit message 与源码注释原样保留）合入本仓库：基底 `6238038cb5`（rc.2 同步点）→ 上游 tip `f346a55ea1`，上游区间 **251 个提交**、**1853 个路径**（+43350 −12011），其中包含上游对 `deepseek-ai/deepseek-harness` 的 **0.3.0-rc.3 同步 merge**（`43dde1b453`，基底 `5cbf6b8d61` → `d87fa15ef2`）。合并后 `HEAD..upstream/main` 为空，上游全部提交与消息均已进入历史（随后继续同步至上游 tip `e3c52c8458`，见下节「0.3.0-rc.3 发布修复」）。

### 上游同步要点（deepseek-harness 0.3.0-rc.3 线 + birdcoder2 release）

* **Linux 桌面支持收敛**：Linux AppImage 获得完整 CLI 命令管理（安装/修复/移除、路径冲突与占用保护、移动后自动采纳同版本路径）；Windows 与 Linux 共用应用/编辑顶栏菜单，Linux 自绘窗口按钮并在全屏期间隐藏/恢复；Dock、Alt+F4、Ctrl+Q 统一走应用退出；Linux 托盘、深色窗口描边、欢迎页应用内关于弹窗、AppImage per-user 软链与桌面身份注册、退出确认改为对可见窗口模态。
* **Linux 菜单与终端编辑**：Linux 顶栏 Edit 改用原生 Copy 命令，终端聚焦时仅保留 Copy/Paste/Select All 且不向终端注入模拟按键；Linux 欢迎窗口 Ctrl+W 关闭语义与 macOS 菜单声明齐平。
* **Session fork 存储语义**：Session fork 改为基于父 Session 已存前缀与 continuation 落盘，JSONL 仅在读完父 fork 前缀后采纳子 writer；`session.fork` 与 `sidechat.fork` 共用一个 Host fork；只在已存事件处 fork，拒绝 cut 越过存储上界。
* **插件槽位与 UI 扩展**：`ui-workspace` 新增 `sidebar.workspaces.header.action` 槽位；`ui-conversation` 支持插件标记 New Session 工作区控件；目录选择器可由 owner 自定义标题；连接器展示已选 server 数量并支持从 Kimi Code / ZCode 导入 MCP。
* **CUA / 回答超时 / 动画预览**：user-questions 拆分阻塞等待与超时并强化过期竞态；CUA 审批支持可选阻塞超时（默认 30s 自动拒绝）；Computer Use 默认开启并带一次性 composer 首用提示与内置 skill；app-cast/CUA 预览新增 Windows/macOS 虚拟指针、透明 GPU overlay、后效渲染改 Client 槽位、动画按单调时钟采样。
* **Telemetry / IM / 进度反馈**：`DSH_TELEMETRY_MODE` 统一选择 feedback/product 通道并在 Web 与 Desktop 共享 Host 属性；IM 引入 Thread-as-Chat、统一 `im/resolve-chat`、`im/send-markdown` 与出站发布管线；exec-host SSH 显示连接进度与日志并使用目标机 Node/ripgrep；多步工具执行期间共享简短进度。
* **聊天统计、构建与发布**：composer 统计改读 Session projections 并清理废弃 token timing；vendor 包统一升级（cordis 4.2.1、cosmokit 1.10.1、element 0.3.2、im/core 5.0.2、schemastery 3.20.1 等）；预览与审批评分展示修正；Windows CUA 输入保持与释放逻辑收敛。
* **markets 与目录刷新（`940046babe` 等）**：技能与专家目录刷新并支持 git 导入；`ui-chat` 回合指标与旧技能上传通道随上游退役（移除 `turn-metrics.ts` 与 `skillUpload.ts`）；`v0.2.3-alpha.4` 旧升级指南随上游清理。
* **其余修复**：macOS app-cast 子窗口与祖先预览复用/隐藏规则、Windows 指针窗口跟随、CUA 过夜与关闭清理；settings-models 推理等级 Off 可编辑；ui-schedule/agent-presets/chat 文案与行为校准；package versions 全量对齐 `0.3.0-rc.3`。

### 本仓库（sdkwork-aidaxuesheng）本次更新

* **本地提交先行落地（`7849964ef3`）**：提交并推送了工作区既有改动——退役模板库组件 `ui-sdkwork-template-library`（整包、bundle 挂载、tsconfig/模式/标题/locale、OEM `ui.templateLibrary` 开关、侧栏项、生成目录与文档，anchor 记入 `deletedByFork` 防回流，`ui-sdkwork-deploy` 模板安装/发布能力保留）；移除桌面壳内嵌 OpenMausBot 运行时（`main.ts` 钩子、`preload-ogb.ts`、`iam-preload.ts` 相关导入）；同步各 `AGENTS.md` 的 OEM 部署标准块。
* **品牌与标识保持本仓库版本**：产品名 **AI学伴**、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng`、图标与欢迎页 `BirdLogo` / `BirdWordmark` / `LoginPanel`、`api.aidaxuesheng.com` 反馈域名（`ui-sdkwork-feedback` 描述保留并随版本族升级到 `0.3.0-rc.3`）全部保持；`EmptyHero` 等 fork 品牌面未被上游覆盖。
* **八语言桌面字典完整保留并吸收上游新文案**：上游 `43dde1b453` 合并时意外将 `apps/desktop/src/locale.ts` 截断为仅 en/zh（丢失 ja/es/fr/de/ru/pt 与品牌辅助函数）；本仓库按 fork 契约恢复并保留全部 **8 种语言**字典与 `DesktopMessages`/品牌/命令替换机制，同时把上游新增的 `cliCommandAppImage`、`cliCommandImageConflict`、`cliCommandMoveImage`、`cliCommandRegistration`、`cliCommandRestoreEntry`、`cliCommandEntryOccupied`、`cliCommandPathHint`、`minimizeWindow`、`toggleMaximize`、`closeWindow` 与更新后的 `cliCommandLocation`/`Installed`/`NotInstalled`/`Broken`/`Switch`/`Removed` 文案翻译并应用到全部 8 种语言（默认命令 token 为 `aidaxuesheng`）。
* **桌面行为与文档双向合并**：`main.ts` 采用上游 `items()` 菜单结构（Linux 隐藏退出快捷键）并保留 fork 本地化品牌标签；`preload-menu.ts` 保留 fork 的 `CAPTION_MENU_VISIBLE = false` 隐藏顶栏标签差异并吸收上游 `installCaptionMenu` 重命名与 Linux 终端编辑能力；`command-management.spec.ts` 吸收上游 Linux/AppImage 平台矩阵并保持 `aidaxuesheng` 路径；`apps/desktop/README(.zh).md` 合入上游 Linux 命令、顶栏/全屏与 Linux 设置路径段落并保留本仓库品牌与命令名，重录双语配对。
* **OEM 域名族与生成物收敛**：`etc/brand-domains.json` 保持 `aidaxuesheng.com` 为主域且族内顺序以本部署为先；`materialize-topology-env.mjs` 重物化 10 份 `etc/topology/*.env`，`materialize-client-env.mjs --oem-domain aidaxuesheng.com` 重物化 80 份客户端 env，结果与 fork 基线逐字节一致（上游环境改动为其 OEM/域名专属值，无新增键）。上游新增的 `etc/oem/aidaxuesheng/`（爱大学生 OEM 绑定及其 surface 配置）与 fork 默认 `birdcoder` 绑定（AI学伴，主域同为 `aidaxuesheng.com`）冲突，且 OEM 目录强制主域唯一，已整体移除并记入 anchor `deletedByFork`，目录默认保持 `birdcoder`，并保留 `birdcoder-com`（BirdCoder）。
* **SDKWork 连接器双向合并**：`plugins/sdkwork-mcp-connector/ui/index.html` 保留 fork 的后台市场刷新保留卡片/焦点回滚、`keepList` 渲染复用与 locale 声明顺序修复，同时吸收上游 `loadingViewHtml()` 加载视图与新版 `loadMarket`/`loadInstalled` 结构；`plugins/sdkwork-mcp-connector` 其余上游改动正常并入。
* **精确冲突处置**：本轮共 **112** 处冲突，其中 90 份生成 env/topology 文件由官方物化器重新生成（非手改），`etc/brand-domains.json` 与 `etc/oem/oem.catalog.json` 按 fork 域名族手工收敛，`README.i18n.yaml` 与笔记配对记录重新生成；`command-management-{darwin,win32,linux}-{en-US,zh-CN}.json` 6 份快照按合并后八语言字典与 Linux 行为重生成，`command-management.spec.ts` 8/8 通过；全局无冲突标记与未合并索引。
* **上游删除与新增处置**：上游 6 个删除路径（旧升级指南 3 文件、`ui-chat` turn-metrics 2 文件、`ui-sdkwork-markets` skillUpload 1 文件）随上游删除；上游新增的 markets、CUA/app-cast、context/进度等路径均已并入（仅排除与 fork 默认绑定主域冲突的 `etc/oem/aidaxuesheng/`）；未删除任何 fork 组件目录与品牌资产。
* **版本族对齐**：根 `package.json` 与全部随上游发布的成员统一到 `0.3.0-rc.3`，fork-only 成员同步对齐，避免 `DshFamily.verifyVersions` 在打包前不一致。
* **依赖 pin 前移与打包门禁修复**：全部 44 个 SDKWork 依赖仓库 pin（`scripts/sdkwork-sources.manifest.json`）与 `agent.workflow.json` 同步推进到各仓库当前 `main`，并同步更新 `agent.workflow.json` 的 `release.defaultVersion` 为 `0.3.0-rc.3`；修复 host aggregate 类型检查（`apps/desktop/tests/main-startup.spec.ts` 重复 `commandLine` 键与未定义 `platform`、`packages/host/sdkwork-skillhub/tests/routes.spec.ts` 归档与 fetch mock 类型）及 `native/system/test/entry.test.js` 过时的无条件 ASAR 断言；`pnpm run build:official` 13/13 门禁通过，本地 Windows unsigned 打包产出 `aidaxuesheng-0.3.0-rc.3-win-x64.exe/.zip`。
* **按快速交付要求**：本轮以代码同步完整、fork 能力不丢为首要目标，未把全量 `typecheck` / 全量测试 / 六平台打包作为合并前置，合并后的类型与快照债务留待后续单独收口。

### 0.3.0-rc.3 发布修复

以下同步上游 `sdkwork-birdcoder2` 在 `f346a55ea1` 之后的 5 个提交（上游 tip `e3c52c8458`）：

* **上游 `541aa3b67b`（unblock the 0.3.0-rc.3 packaging gates）**：lockfile 依赖收敛——补写 `cua-animations` 的 react/react-dom override 后 specifier（`^19.3.1` → `19.3.1`），为 `plugins/dsh-better-sidebar` 的精确 `@deepseek-ai/cordis@4.2.0` / `@deepseek-ai/cordis-plugin-include@1.2.0` 声明增加 workspace override（→ 4.2.1 / 1.2.1）并同步 lockfile；桌面 locale 按 8 种语言（en/zh/ja/es/fr/de/ru/pt）恢复完整键集；typecheck 修复——`main-startup.spec.ts` 合并 `commandLine` mock（`appendSwitch` + `getSwitchValue`）并恢复 `darwin`/`linux` 参数化菜单用例、`row-menus-plugin.client.spec.tsx` 补齐 `useHeaderActionCount`、`sdkwork-skillhub/routes.spec.ts` 的 zip 返回类型改为 `Uint8Array<ArrayBuffer>` 并标注 fetch mock 参数；OEM 重新 materialize topology（10 个）与客户端 env（80 个）；子模块推进到 `plugins/ds-harness-remote` → `8a3cbce`、`plugins/sdkwork-OpenMausBot` → `5f4e34181`。
* **上游 `7dde9f079f`（map sibling package roots and align brand domain origins）**：`etc/sdkwork.deployment.config.json` 的 `cloudApiBaseUrl` 环境族补入 `aidaxuesheng.com` 来源，`tsconfig.base.json` 映射 sibling package roots。
* **上游 `f6f275ef99`（launch TypeScript through tsc-compat in root scripts）**：根 `package.json` 的 host/client/contracts-ready 构建脚本改为 `tsc-compat`，`scripts/ci-workflow.spec.ts` 同步断言。
* **上游 `1adfc9d675`（drop sibling aliases the pinned closure does not import）**：`tsconfig.base.json` 移除 pinned closure 未引用的 sibling alias。
* **上游 `e3c52c8458`（pin sdkwork-specs at the OEM surface-config standard）**：`.github/workflows/release.yml` 将 `sdkwork-specs` 固定到 `e0a7869c7c4a`。

本仓库（sdkwork-aidaxuesheng）本轮同步的处置与更新：

* **本地提交先行落地**：提交并推送 `8a105222de`（`docs(agents): align tenant identity standard v3`）与 `6b722726cb`（`fix(build): repair rc.3 client test typecheck fixtures`，补齐 `row-menus-plugin.client.spec.tsx` 的 `useHeaderActionCount` 与 `ui-sdkwork-dns` 测试的 `DomainVerificationFileResponse.hostname` fixture）。
* **生成物保持 fork 域名族与 OEM 绑定**：本轮 95 处冲突中，90 份生成 env/topology 文件（键集与上游完全一致）与 `etc/sdkwork.deployment.config.json` 保留本仓库 `aidaxuesheng.com` 主域族、`harness*.aidaxuesheng.com` 应用来源与 `production.publicHosts` 配置，不采用上游面向 `birdcoder.com` 的重物化值。
* **桌面八语言字典保留 fork 品牌并吸收上游文案**：`apps/desktop/src/locale.ts` 完整保留 fork 的 8 语言 210 键字典、`DesktopMessages`/`DESKTOP_SHIPPED_BRAND`/`DESKTOP_DEFAULT_COMMAND = 'aidaxuesheng'` 与品牌/命令替换辅助函数；吸收上游 `541aa3b67b` 更新的 `cliCommandShadowed` 新文案（en/zh 直接采用，ja/es/fr/de/ru/pt 同步翻译，命令 token 保持 `aidaxuesheng`）。
* **测试修复双向一致**：`packages/host/sdkwork-skillhub/tests/routes.spec.ts` 采用上游 `Uint8Array<ArrayBuffer>` 归档实现与 fetch mock 参数标注；`apps/desktop/tests/main-startup.spec.ts` 自动合并上游的 `commandLine` 双 mock 与平台参数化菜单用例。
* **依赖收敛**：`pnpm-workspace.yaml` 吸收上游 `dsh-better-sidebar` 的 cordis / cordis-plugin-include 精确版本 override，并重新生成 `pnpm-lock.yaml` 与合并后的 workspace 一致。
* **同步范围与风险控制**：以 `git merge --no-ff upstream/main` 合入全部上游提交、commit message 与注释；未删除任何 fork 组件、品牌资产或 SDKWork 自定义实现；按快速交付要求未把全量 `typecheck` / 全量测试 / 打包作为合并前置，遗留的编译与测试问题留待后续单独收口。

### 同步复核（2026-12-17）

* **上游无新增提交、无空 merge**：本地改动先行提交并推送（`e9c32be7d3`）后重新 fetch `sdkwork-ai/sdkwork-birdcoder2`，远端 `main` tip 仍为 `e3c52c8458`（`birdcoder-v0.3.0-rc.3` 发布工作线），且该 tip 已是本仓库 `HEAD` 祖先（由 merge 提交 `107b41107a` 引入，`HEAD..upstream/main` 为空），故本轮不创建空 merge commit、原样保留上游全部提交记录与 message；同步 anchor（`.sdkwork/upstream-sync-anchor.json`）由 `f346a55ea1`/`birdcoder-v0.3.0-rc.2` 刷新至 `e3c52c8458`/`birdcoder-v0.3.0-rc.3`，保留全部 `keptByFork`/`deletedByFork`/`modifiedByFork` 裁决记录，并打本地同步 tag `sync/upstream-e3c52c8-20261217`。
* **fork 更新（`e9c32be7d3`）**：英文展示名统一为 `AIXueban`——桌面壳字典（`apps/desktop/src/locale.ts`）、客户端 locale 与 OEM brand helper、品牌清单 `displayNames.en` 及 OEM identity 门禁同步更新，受影响快照已重录；中文展示名 **AI学伴**、ASCII 桌面身份 `aidaxuesheng` 与图标资产不变。
* **品牌与 SDKWork 面复核**：`BirdLogo` 仍为侧栏/官方/hero 品牌面渲染（`BirdWordmark` 官方名称槽计数 1、桌面窗口图标接线计数 3、boot 品牌计数 1），上游鱼标仅存于 `ui-primitives` 与 experimental liveshare 的上游面，未落到 fork 展示面；sdkwork 路径计数与合并前备份一致（4447），未删除任何 fork 组件；四处子模块内部 `AGENTS.md` 标准块脏改动未并入超项目（指针未变，第三方插件只读契约不变）。
