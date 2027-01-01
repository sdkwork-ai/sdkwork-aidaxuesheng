# AI学伴 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本。

## 0.4.1-alpha.1（2026-12-31）

本版以五次真实双父 merge（非 squash/rebase）把 `sdkwork-ai/sdkwork-birdcoder2` 从 `3f122f07c9` 同步到 `a578e0d708`（含上游 `deepseek-ai/deepseek-harness` 从 `0.4.0-rc.1`（`a27af8b272`）到 `0.4.1-alpha.1`（`c66d0951286d8351e85186dc50d660ae2703ba4c`，`dsh-v0.4.1-alpha.1`）的全部 356 个上游提交，五轮合计 420 个提交，完整保留上游提交历史、提交消息与源码注释），并在其上完整保留全部 AI学伴 / SDKWork 扩展能力：`ui-sdkwork-*` 客户端组件、`sdkwork-*` Host/Bundle 包、内置插件、IAM/OEM 品牌清单、AI学伴 图标与标语、`aidaxuesheng.com` 域名族、桌面端打包与发布车道均不受合并影响。全部 549 个 release 成员版本与一方自定义插件 `@sdkwork/dsh-mcp-connector` 统一为 `0.4.1-alpha.1`。

### 上游同步要点（`a27af8b272` → `c66d095128`，356 个提交）

* **新增功能**：自动权限审查模式升级，提升判断准确性并降低打扰；五种会话模式简化为智能体模式，聊天模式与传统模式可在高级设置中单独开关。
* **体验优化**：对话 Markdown 排版收紧标题/链接/段落间距并改进嵌套列表缩进；对话失败提示改为按错误码显示本地化原因、原始错误收进可展开详情（`failure-copy` 与 `message.failure*` 失败字典）；子智能体支持按提供方选择模型、单独授权父模型并锁定默认项；Computer Use 支持按 Agent 预设维度开关，极简模式默认不提供；侧栏普通文本预览改用代码查看器并支持文件内查找、复制与行号定位。
* **问题修复**：修复空闲且已有保留队列时发送新消息错显为对话气泡；修复低版本会话迁移保留权限预设、沙箱模式与审批策略；修复窄标题栏隐藏会话预设标签与「引用文本」悬浮胶囊被选中；修复 Windows Computer Use 静止窗口误报 `WINDOW_CHANGED`、桌面端后台输入抢占主窗口焦点、Windows 在安装目录内添加工作区缺少二次确认；修复 Linux AppImage `workspace-write` 沙箱子进程启动与 Python SDK Landlock 沙箱。
* **Cordis 与运行时**：Cordis 包名称解析支持 `cordis` 与 `@deepseek-ai/cordis` 重定向到同一模块实例；同步 `ctx.use()` 替代 `ctx.plugin()`、生命周期 `id` / `isLive` / `isReady` / `isDisposed`、`FiberError` 替代 `CordisError`、`ctx.serial()` / `ctx.bail()` 终止判断与 `fiber.signal` 时机调整；Bash 与 PowerShell 共用 `@deepseek-ai/dsh-shell-local` 单次命令生命周期；`writeText` / `writeBytes` 要求显式 `FsWriteOptions` 创建模式，SSH 升级到协议 4；`pi-ai` 适配器与 OAR 运行时升级至 1.12.0。
* **接口与插件**：`deepseekAccount` 分拆通知与聊天记录导出接口；`ctx.agentPresets.recompose()` 改为 `ctx.agentPresets.select(agent, id)`；工具调用界面新增 `tool.call.annotation` 附属位；实验性插件分组添加会话搜索插件。

### 上游增量同步要点（`d01006a3cd` → `f1ba90cfc6`，12 个提交）

* **SDKWork 组件增强**：`ui-sdkwork-collections` 新增懒加载 Markdown 编辑器、集合条目与存储/标签界面增强，并补齐对应测试与文档。
* **Blob 文档预览与布局修复**：`ui-sdkwork-*` 预览组件（`audio` / `docx` / `image` / `pdf` / `pptx` / `video` / `xlsx`）适配 `Blob` 字节读取，恢复合并后的会话布局 CSS 与 `InputHub.holdDraft` 空会话守卫，同步配置、持久化、插件与 Cordis 目录及 CI workflow 规范。
* **发布与 OEM 环境**：`workflow_release_packages --verify-local` 与发布工作流统一 TypeScript 6 编译器选择；修复动态 SDKWork SDK 解析进入打包闭包的问题；`package.json` 清除重复脚本键；物化 `aidaxuesheng.com` 与 `birdcoder.com` 两个 OEM 的 access-token 矩阵与拓扑环境，并对齐插件子模块指针。
* **合并后回归补齐**（同步 upstream `CHANGELOG.md` 当前版本条目）：`deepseek-account` 对齐上游 `bizApiOrigins` / `authorize` / `parseApiResponse` 与 `deepseekAuth` 凭据源，同时补齐本仓库 OEM hosted `applicationOrigins` 经 TLS 代理回调的路由接受规则（保留上游对不可信 Host 与跨监听器的拒绝）；重新物化全端 OEM 环境文件与发布打包脚本。

### 上游增量同步要点（`f1ba90cfc6` → `32895235aa`，2 个提交）

* **模型目录与凭据行为**（`ea4c80f6c6`）：`modelCatalogEnabled` 默认改为 `false`，使本地 `birdcoder` 中转路由默认保留完整的 `sdkwork-models` 构建期模型种子，需要运营端前端模型面时再显式开启；退出登录后刷新会丢弃缓存或 shell 投影的暴露并撤回已发布策略；组织提供方注册到独立的 `sdkwork-org-` 命名空间，不替换本地路由；同步 `config-catalog.md` / `config-catalog.zh.md` 与 `birdcoder-account` 文档和测试。
* **打包与文档暂存健壮性**（`ea4c80f6c6`）：跳过 electron-builder 的 workspace 原生重建遍历，避免扫描兄弟仓库 junction；`stage-dsh-docs` 并发文件复制兼容 Windows `ENOTEMPTY` / `EPERM`；`apps/desktop/src/iam-session.ts` 与对应测试同步更新。
* **插件子模块推进**（`32895235aa`）：`plugins/ds-harness-remote` 推进至 `08fda789`（HTTP fail-closed、attention 初始快照、IAM 凭据刷新路由），`plugins/sdkwork-OpenMausBot` 推进至 `93900490`（合并 upstream/main 并保留 fork 定制，0.1.227）。

### 上游增量同步要点（`32895235aa` → `c3473593fc`，13 个提交）

* **品牌与桌面端口隔离**（`258d7107a8`、`7392216d3e`）：新增 `aidaxuesheng` 第二发布品牌与 `brands/<key>.oem.json` 部署 profile 校验，引入 `BRAND_PORT_BLOCK`（9 个连续回环端口）、`brandIdentityCollisions` / `brandPortCollisions` / `brandSetCollisions` / `validateBrandSet`、`developmentLanePorts` 与 `developmentLaneRoot`，打包与 dev 启动前拒绝已安装身份或端口块冲突的品牌集合；补齐严格可选类型测试。
* **IAM 浏览器登录与客户端加固**（`258d7107a8`、`76fd37c258`、`eec215e5de`）：Web 端显式 `signInMethod: browser` 走全页 OAuth 重定向（`sdkwork.iam.webAuthFlow.v1` + `surface: "web"` 兑换 + `dsh.iam.session` 持久化），桌面适配器构造失败经失败卡片反馈；加固 `ui-sdkwork-about`、`ui-sdkwork-deploy`、`ui-sdkwork-message-center` 表面并同步双语 README。
* **模型提供方模态与 UI 打磨**（`694796e15c`、`a6bd76be11`、`da767dcdba`）：`modelProviderConfigModality`（默认 `text`）贯通 loader、配置 schema 与 Cloud Router retriever，按模态过滤缓存/投影文档并导出 `ModelProviderModality` / `ModelProviderConfigRequest`；打磨 `ui-sdkwork-collections` 集合页布局与 `ui-sdkwork-token-plan` 文案。
* **打包与发布健壮性**（`4811bf6498`、`0cb15c524a`、`2dc615a513`）：把 Windows installer 资源准备提取为共享 helper 并由无条件 `beforePack` 调用，修复 `npmRebuild: false` 下 win-x64 / win-arm64 缺少 `uninstaller-sidebar.bmp`；`releaseIsComplete` 要求所有资产都晚于本次打包运行创建，拒绝旧版本残留资产；`plugins/ds-harness-remote` 推进至 `ef8c4b49`。
* **文档与记录**（`257668945f`、`c3473593fc`、`0d5434c4d2`）：修正桌面 session exchange 资源名、记录共享 token-manager 迁移完成，并合入上游 `origin/main` 合并提交。

### 上游增量同步要点（`c3473593fc` → `a578e0d708`，14 个提交）

* **SDKWork 插件契约与 token-manager 清理**（`3480e46d1b`、`97a11e4bc3`）：移除 `ui-sdkwork-*` 宿主中过时的 `iam` / token-manager 同步债务，统一对齐类型化 SDK 契约与 `sdk-common.d.ts`；涉及 `apikey`、`certificate`、`deploy`、`dns`、`feedback`、`mini-program-accounts`、`model-price-group`、`official-accounts`、`share` 等插件及双语文档。
* **专家、知识库与市场交互**（`ca9b58638e`、`a8a6ca4f9f`、`8050142f98`、`0173a03ad2`、`b0186dc87a`、`2f163ce992`、`1dcf054179`、`773e3b950e`）：补齐知识库对话交互与弹窗错误分类（`classifyKnowledgeFailure`、多选提示、禁止访问文案），`ui-sdkwork-markets` 新增专家入口并支持先打开面板再发布落地请求，账号切换时清理知识 RAG 范围，优化文件选择器与专家/市场页面，修复专家行选项渲染为 `Promise.resolve(expertOptions(t))`。
* **IAM 与远程访问路由**（`6ebf51929c`、`805a09d16a`、`674fe3175b`、`a578e0d708`）：新增桌面 session exchange 流程并扩展 deeplink 登录 e2e 覆盖；`web-app/cordis.patch.yml` 中 `ds-harness-remote` 改为注入 `oem`，由所选 OEM 部署的 `ctx.oem.sdkwork.iamBaseUrl` / `iamAuthorizeBaseUrl` 解析 `serverUrl` / `platformUrl`，仅开发环境放行该 profile 自身主机，删除静态 `apps/{desktop,web}/etc/env.cloud.production.env` 覆盖；`plugins/ds-harness-remote` 推进至 `4103a007`（IAM 凭据刷新恢复、设备在线状态与 server API 加固）。

### 本仓库（sdkwork-aidaxuesheng）同步更新

* **同步范围**：先提交并推送本地 `chore: sync aidaxuesheng.com access-token matrix and OEM anchors` 及与 `origin/main` 的合并，再以两次真实双父 merge 依次合入 `d01006a3cd` 与 `f1ba90cfc6`，上游全部提交消息、注释与 upstream `CHANGELOG.md` 当前版本要点同步进入本版本，未做 squash/rebase/cherry-pick。
* **品牌与 OEM 规范**：产品名 **AI学伴**、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng` / `com.aidaxuesheng.app`、根域名 `aidaxuesheng.com` 及衍生 `api.aidaxuesheng.com` / `platform.aidaxuesheng.com` / `docs.aidaxuesheng.com`、`aidaxuesheng://auth/callback` OAuth 回调、`BirdLogo` / `BirdWordmark` / `favicon.png` 派生图标、标语与欢迎页资产全部保持本仓库版本；上游的 BirdCoder 图标、标语、域名与 OAuth 注册项未覆盖本仓库 OEM 内容。`etc/oem/aidaxuesheng/` 按 anchor 的 `deletedByFork` 决策保留删除，`etc/oem/birdcoder/config/aidaxuesheng.com/*` 的令牌矩阵与绑定哈希保持本仓库 `aidaxuesheng.com` 值。
* **冲突解决与本地功能保留**：131 个冲突文件逐项双向合并——51 个 `etc/oem/aidaxuesheng/` 删除/修改冲突按裁决保留删除；31 个 OEM 绑定冲突保留本仓库令牌与哈希；18 个 `AGENTS.md` 注入冲突保留本仓库 SDKWork 标准；CI 保留 `DISPATCH_RELEASE_TAG`、修复条件与 `setup-sdkwork-siblings`，同时吸收上游 `OEM_DOMAIN` 回退、`SDKWORK_OEM_DOMAIN` 注入、`&upload-results` 与 `macos-15-intel` 矩阵；`apps/desktop/scripts/dev.ts` 保留品牌多车道端口/主目录并吸收上游 `arch` 检测、`prepareDevelopmentElectron` 焦点补丁与 `installationDirectoryEnvironment`；`pack-container.ts` 保留 `containerBundleDirectory` 并吸收上游 `resolveOem`；`agent.app.config.json` 保留 OEM 回调并吸收新增 localhost 回调；`SettingsMenuRoot.tsx` 吸收企业席位 `Tooltip` 并保留 OEM 设置菜单形态；`remote-default-responses.ts` 合并本仓库 bonus 默认响应与上游 `accountNotifications/*` 重命名；`ui-agent-preset` / `ui-conversation` 本地化采用上游新文案；`pnpm-lock.yaml` 按合并后源码重新修复对齐；双语配对哈希已重算。
* **本轮增量冲突裁决**：`d01006a3cd..f1ba90cfc6` 的 5 个冲突逐项双向合并——`build-openmausbot-payload.ts` 采用上游 Vite UI 构建与 `build:server`（规避子模块 TypeScript 7 的 `noEmit` 测试类型检查）并保留本仓库 6 GB 堆上限，同步更新对应测试；`skeleton.client.spec.tsx` 保留 **AI学伴** 首页标语「帮助大学生成长与实现梦想」与无预览徽章；`api-proxy.ts` 保留本仓库 `select()` 注释；`ds-harness-remote` 取上游 `b897e32c`；`pnpm-lock.yaml` 取上游后按本仓库工作区与子模块指针重新生成。其余上游改动（Markdown 编辑器、Blob 预览、布局/CSS 修复、目录重生成、OEM 令牌矩阵与拓扑）完整合入。
* **版本一致性与子模块**：全部 549 个 released manifest 与一方自定义插件 `@sdkwork/dsh-mcp-connector` 统一为 `0.4.1-alpha.1`，`verify-version-sync` 全绿（`dsh release members must share one version`）。四个子模块全部对齐上游/远端 `main` 最新提交并更新 gitlink：`ds-harness-remote` (`08fda789`)、`dsh-better-sidebar` (`ede7f7dc`)、`dsh-ui-usage-billing` (`8ca26b1b`)、`sdkwork-OpenMausBot` (`93900490`)，均无未推送提交；子模块本地 `core-js` / `workerd` 构建允许项另存于 `sdkwork-OpenMausBot` 的 `fork/aidaxuesheng-allow-builds` 分支并已推送，不干扰与上游的 gitlink 对齐。
* **发布车道修复**：修复 Windows checkout 的 `CLAUDE.md` 符号链接过长失败（转为常规文件）、桌面端 OEM 品牌选择（`aidaxuesheng.com` 绑定 `brands/aidaxuesheng.json` / `com.aidaxuesheng.app`）、OpenMausBot payload 构建堆内存与 Vite 编译、`pnpm-lock.yaml` 过期，以及 Desktop 打包闭包中兄弟工作区包解析；完成 `sdkwork-aidaxuesheng-v0.4.1-alpha.1` 发布（31 个资产，GitHub Latest）。
* **第三轮增量冲突裁决与本地保留**：先提交并推送本仓库 7 个 `ui-sdkwork-*-preview` 组件的本地改动（`5d96a09484`，直接使用 `useBlobBytes` 解出的字节数组，避免重复的 `Blob.arrayBuffer()` 拷贝），再以真实双父 merge `3d07d8abd3` 合入 `f1ba90cfc6..32895235aa` 的 2 个上游提交；2 处冲突（`birdcoder-account/README.md` 与 `README.zh.md`）采用上游 `modelCatalogEnabled: false` 默认值与注释，同时保留本仓库 `https://api.aidaxuesheng.com/app/v3/api/ai/frontend_config` OEM 端点；AI学伴 图标、标语、域名族与全部 `sdkwork` 自定义组件不受影响。
* **第四轮增量冲突裁决与本地保留**：先确认本地工作树与 `origin/main` 一致（`e9036caeb6`），再以真实双父 merge `8f773b7a2f` 合入 `32895235aa..c3473593fc` 的 13 个上游提交；19 处冲突逐项双向合并——`brands/aidaxuesheng.json` / `aidaxuesheng.oem.json` 保持 **AI学伴** 显示名、`displayNames`、`aidaxuesheng` ASCII 身份与 SDKWork 厂商，吸纳上游 `demo` 环境与 `companyName` 字段；`brand-manifest.mjs` / `.d.mts` 保留本地化显示名与嵌入式出厂清单并吸纳身份/端口集合校验；`dev.ts` 保留每条通道独立的 home / runtime / web 快照与文档路径，吸纳非出厂品牌的状态根目录、`DSH_OEM_CONFIG` 与品牌端口派生；`oem-packaging-context.mjs` 吸纳 `validateBrandSet` 并保持 `aidaxuesheng.com` 绑定出厂品牌；`electron-builder-config.mjs` 保留本地化安装器文案与 `beforePack` 守卫并合并上游 `beforeBuild` 包装与 fixture 条件；`openmausbot/index.ts` 合并品牌 home 与非出厂品牌目录名；测试 fixture 保持 `aidaxuesheng` / `19400` 期望并吸纳新断言；IAM 双语 README 合并 Web OAuth 全页重定向文档并保留 `clientId: aidaxuesheng` 与 `aidaxuesheng://auth/callback`，配对哈希已重算。AI学伴 图标、标语、域名族与全部 `sdkwork` 自定义组件不受影响。
* **第五轮增量冲突裁决与本地保留**：本地工作树与 `origin/main` 一致（`bf12de0df5`），以真实双父 merge `abf9e4c393` 合入 `c3473593fc..a578e0d708` 的 14 个上游提交；15 处冲突逐项双向合并——按上游删除移除 `apps/desktop/etc/env.cloud.production.env`、`apps/web/etc/env.cloud.production.env` 与 `etc/oem/aidaxuesheng/` 下的两条生产环境文件，远程访问改由所选 OEM 部署的 `ctx.oem.sdkwork.iamBaseUrl` 解析；`etc/oem/birdcoder/config/aidaxuesheng.com/aidaxuesheng.com.manifest.json` 保留本仓库 `api.aidaxuesheng.com` / **AI学伴** 环境文件对应哈希；`ui-sdkwork-capabilities` 吸纳上游 `classifyKnowledgeFailure` 重构、多选提示、禁止访问文案、专家行 `Promise.resolve` 渲染及扩展测试，保留本仓库「连接器 / 专家中心 / 资料库」本地化文案与检索键并重算双语配对哈希；`ui-sdkwork-markets` 专家入口测试采用上游先开面板断言；`ui-sdkwork-model-price-group` 测试移除过时 `iam` 依赖并保持 `https://api.aidaxuesheng.com` OEM 端点；`plugins/ds-harness-remote` 随上游推进至 `4103a007` 并快进子模块工作树。AI学伴 图标、标语、域名族与全部 `sdkwork` 自定义组件不受影响。
* **同步核验与锚点**：核对 upstream `dsh-v0.4.1-alpha.1` release notes，上游核心能力（自动权限审查、会话模式简化、本地化失败详情、子智能体模型选择、Cordis `ctx.use()` 生命周期迁移、`pi-ai` 1.12.0、`writeText`/`writeBytes` 显式创建模式、桌面与 Linux 沙箱修复、`deepseekAccount` 接口分拆、Markdown 编辑器、Blob 预览，以及本轮品牌/端口集合校验、IAM Web OAuth、模型提供方模态、Windows installer 与发布资产防陈旧、SDKWork 插件契约清理、专家/知识库交互与 OEM 远程访问路由）均已合入；`scripts/sync-upstream.sh verify` 全项通过（上游未触碰文件与上游字节一致、OEM 门禁与 549 个版本族全绿）；同步锚点推进到 `a578e0d708` / `birdcoder-v0.4.1-alpha.1`；本 CHANGELOG 仅保留当前版本 `0.4.1-alpha.1`，不叠加历史版本条目。
* **校验说明**：优先保证上游代码与 fork 功能完整合入，编译与测试差异在合并完成后按既有迭代流程收敛。

### 上游增量同步要点（`a578e0d708` → `30da64afe9`，2 个提交）

* **IAM 统一会话兑换契约**（`d2054815c6`）：桌面端浏览器登录回调通过生成的 IAM app SDK 完成统一会话兑换；新增 `scripts/verify-sdkwork-iam-session-exchange.mjs` 依赖契约门禁，校验 pin 的 `sdkwork-iam` 桌面认证与 app SDK 已绑定 `oauth.sessionExchanges.create` 且不再引用已退役的 `desktopSessions`，并接入 `scripts/build.ts` 构建门禁图（`sdkwork-iam-session-exchange`，与 `better-sidebar` / `ds-harness-remote` / `sdkwork-mcp-connector` 同级）；`sdkwork-sources.manifest.json` 与 `agent.workflow.json` 的 `sdkwork-iam` pin 推进至 `fc8dbddb`，`package.json` 新增 `verify-sdkwork-iam-session-exchange` 脚本。
* **打包依赖 pin 保鲜规范**（`30da64afe9`）：`AGENTS.md` 新增「Packaged SDKWork sibling dependencies (build-stable contract)」章节，明确 CI 与发布打包只使用 `scripts/sdkwork-sources.manifest.json` 与 `agent.workflow.json` 中 pin 的兄弟库提交、不消费维护者本地较新检出，要求生产包具备可执行的依赖契约门禁（缺能力或残留退役能力时 fail-closed），并在 pin 变更后以 `pnpm run verify-sdkwork-dependencies` 与对应包契约门禁复核。

### 本仓库（sdkwork-aidaxuesheng）本轮同步更新（`a578e0d708` → `30da64afe9`）

* **同步范围**：先提交并推送本地 `docs: add SDK integration documentation and open-source baseline`（`e21d9c5064`），再以真实双父 merge `cc1b1e6340` 合入 `a578e0d708..30da64afe9`；上游两条提交消息、注释与文档原文完整保留，无 squash/rebase/cherry-pick，合并过程无冲突。
* **品牌与自有组件**：**AI学伴** 产品名、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng` / `com.aidaxuesheng.app`、`aidaxuesheng.com` 域名族、`aidaxuesheng://auth/callback` OAuth 回调、AI学伴 图标与标语，以及全部 `ui-sdkwork-*` / `sdkwork-*` 自定义组件均未被上游覆盖；`oidc` / 上游 `AGENTS.md` 只追加章节，未替换本仓库 OEM 规范。
* **兄弟库依赖 pin 全面推进**：`agent.workflow.json` 与 `scripts/sdkwork-sources.manifest.json` 中 38 个有新提交的 SDKWork 兄弟库 pin 全部更新至各自远端 `main` 最新提交（与本地 `../sdkwork-*` 最新 `main` 检出保持一致），其余 6 个确认已是最新；`verify-sdkwork-iam-session-exchange` 契约门禁通过。
* **子模块**：`plugins/ds-harness-remote`（`4103a007`）、`plugins/dsh-better-sidebar`（`ede7f7dc`）、`plugins/dsh-ui-usage-billing`（`8ca26b1b`）、`plugins/sdkwork-OpenMausBot`（`93900490`）均与各自远端 `main` 最新提交一致，无未推送提交。
* **版本一致性**：`verify-version-sync` 校验 549 个 release 成员全部统一为 `0.4.1-alpha.1`，一方自定义插件 `@sdkwork/dsh-mcp-connector` 同为 `0.4.1-alpha.1`。
* **同步锚点与变更日志**：锚点推进至 `30da64afe9` / `birdcoder-v0.4.1-alpha.1`；本 CHANGELOG 仅保留当前版本 `0.4.1-alpha.1` 小节，不叠加历史版本条目。

### 上游增量同步要点（`30da64afe9` → `eb859a0fde`，9 个提交）

* **客户端构建内联与插件打包**（`bd5eb0f536`）：客户端 bundler 将 `@sdkwork` 包根、子路径、通配路径与未作用域 workspace 成员解析到已 pin 的兄弟库源码，并为第三方包同时搜索本包与仓库级安装目录，确保全新发布 runner（无兄弟库 `node_modules` / `dist`）不留下 loader 模块表无法回答的运行时 external；当浏览器 bundle 仍残留 loader 无法回答的运行时 require 时构建失败（仅 Node 内置与可选 `@emotion/is-prop-valid` 探针例外）；SDKWork 依赖门禁拒绝未作用域的 `sdkwork-*` external；`pack-fork-plugins` 改为从随包发布的 bundle 依赖发现已挂载插件（如 `dsh-better-sidebar`），并新增用例；打包运行时 smoke 断言所有已挂载 SDKWork 与 linked 子模块插件启用且 active。
* **打包插件 smoke 兼容组合禁用行**（`8b8bfc77e8`）：期望插件清单改为从实时 Loader 与已安装 bundle inventory 推导——所有条目均被显式 `disabled` 的行（如 `ui-sdkwork-git-pullrequest`）视为有意关闭，完全没有实时条目的行仍必须存在，含启用条目的模块必须 active；linked 子模块插件保持始终必需。
* **客户端编译与依赖契约清理**（`f425908dec`、`3f8b0c687c`）：为 `@sdkwork/iam-desktop-auth` 新增本地声明 facade 并在 `ui-sdkwork-iam` tsconfig 映射，避免其与 `@sdkwork/iam-contracts` 的兄弟库源码进入客户端 emit 程序导致全新兄弟克隆（发布车道）因 `@sdkwork/utils` 指向未构建 `dist/` 报 TS2307；移除 `@deepseek-ai/dsh-subagent` 过时的 `parentAgentOptionsForDelegation` 导出分类（该能力已由 fork 本地重实现），`ui-sdkwork-experts` 仅保留类型导入并归入 `devDependencies`。
* **依赖 pin 与路径对齐**（`e54c695b29`、`9575854356`、`fb1c763bbb`、`eb859a0fde`）：跟随 `sdkwork-collections` 将 TypeScript SDK 目录改名为 `collections-app-sdk-typescript`，同步 `pnpm-workspace.yaml`、`tsconfig.base.json` 与 `pnpm-lock.yaml` importer 及兄弟库依赖变更；刷新 `sdkwork-voice` 以及全部 SDKWork 兄弟库在 `scripts/sdkwork-sources.manifest.json` 与 `agent.workflow.json` 中的 pin。
* **SDK 文档基线**（`84ff9758ff`）：提交 SDK 文档同步生成的开源基线文档（`CODE_OF_CONDUCT.md`、`SECURITY.md`、`sdks/README.md` 及 app SDK 的 `README` / `AGENTS` / `sdk-capabilities.json` / 语言包 README / 集成 skill）。

### 本仓库（sdkwork-aidaxuesheng）本轮同步更新（`30da64afe9` → `eb859a0fde`）

* **同步范围**：先提交并推送本地 `chore(scripts): add prod script for OEM cloud online dev`（`99d167a022`），再以真实双父 merge `bdf88feddf` 合入 `30da64afe9..eb859a0fde` 的 9 个上游提交；上游提交历史、提交消息、源码注释与文档原文完整保留，无 squash/rebase/cherry-pick。
* **冲突解决与本地功能保留**：7 个冲突逐项双向合并——`package-target.ts` 采用上游按已挂载 bundle 依赖发现插件与 `plugin.directory` 参数的新结构，保留本仓库插件打包注释与 pnpm 版本绕过说明；`ui-sdkwork-iam/tsconfig.json` 同时保留本仓库 `@sdkwork/utils` 源码路径映射与上游 `@sdkwork/iam-desktop-auth` 本地 facade 映射；`CODE_OF_CONDUCT.md` / `SECURITY.md` / `sdks/README.md` 保留本仓库既有文档基线；`smoke-runtime.ts` 自动合并后同时具备上游插件 activation inventory 断言、本仓库 `DSH_DESKTOP_HOST_WEB_PORT`（shipped brand 端口）、Office 超时与 mac-x64 LibreOffice 跳过开关；`tsconfig.base.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` 自动合并后同时保留本仓库自定义映射/override 与上游 collections 目录改名。
* **品牌与 OEM 规范**：**AI学伴** 产品名、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng` / `com.aidaxuesheng.app`、`aidaxuesheng.com` 域名族、`aidaxuesheng://auth/callback` OAuth 回调、AI学伴 图标与标语，以及全部 `ui-sdkwork-*` / `sdkwork-*` 自定义组件均未被上游覆盖。合并后 OEM 身份门禁发现 `agent.workflow.json` 的上游基线条目覆盖了 `app.name` / `app.repository` / `release.artifactPrefix`，已恢复为本仓库 OEM 值（`AI学伴` / `sdkwork-ai/sdkwork-aidaxuesheng` / `aidaxuesheng`），`pnpm run verify-oem-identity` 通过（124 个自有表面）。
* **兄弟库依赖 pin 全面推进**：`agent.workflow.json` 与 `scripts/sdkwork-sources.manifest.json` 中 44 个 SDKWork 兄弟库（41 个仓库 + 3 个 rust 仓库）全部 pin 到各自远端 `main` 最新提交，本轮 18 个有新提交的兄弟库（`sdkwork-sdk-commons`、`sdkwork-ui`、`sdkwork-iam`、`sdkwork-appstore`、`sdkwork-cloudrouter`、`sdkwork-order`、`sdkwork-knowledgebase`、`sdkwork-course`、`sdkwork-mcp`、`sdkwork-generations`、`sdkwork-community`、`sdkwork-company`、`sdkwork-agents`、`sdkwork-deployments`、`sdkwork-documents`、`sdkwork-aiot`、`sdkwork-database`、`sdkwork-web-framework`）同步推进，其余 26 个确认已是最新，两份 pin 记录逐项一致。
* **子模块与版本一致性**：四个子模块 `plugins/ds-harness-remote`（`4103a007`）、`plugins/dsh-better-sidebar`（`ede7f7dc`）、`plugins/dsh-ui-usage-billing`（`8ca26b1b`）、`plugins/sdkwork-OpenMausBot`（`93900490`）均与各自远端 `main` 最新提交及上游 gitlink 一致；全部 549 个 release 成员与一方自定义插件 `@sdkwork/dsh-mcp-connector` 保持统一版本 `0.4.1-alpha.1`。
* **同步核验与锚点**：`scripts/sync-upstream.sh verify` 全项通过（32027 个上游未触碰文件与上游字节一致、0 删除、0 冲突残留、品牌契约与 4547 个 sdkwork 路径、OEM 身份/域名族/绑定/拓扑/客户端环境与版本族门禁全绿）；锚点推进至 `eb859a0fde` / `birdcoder-v0.4.1-alpha.1`；本 CHANGELOG 仅保留当前版本 `0.4.1-alpha.1` 小节，不叠加历史版本条目。
* **校验说明**：优先保证上游代码与 fork 功能完整合入，编译与测试差异在合并完成后按既有迭代流程收敛。
