# AI学伴 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本条目。

## 0.4.1-alpha.2（2027-01-02）

本版以真实双父 merge（非 squash/rebase/cherry-pick）把 `sdkwork-ai/sdkwork-birdcoder2` 从 `eb859a0fde` 同步到 `2328d794efd`（394 个提交，完整保留上游提交历史、提交消息与源码注释），其中包含 `deepseek-ai/deepseek-harness` 从 `0.4.1-alpha.1`（`c66d095128`）到 `0.4.1-alpha.2`（`361c7c02f1`，`dsh-v0.4.1-alpha.2`）的全部 380 个上游提交；同步在其上完整保留全部 AI学伴 / SDKWork 扩展能力：`ui-sdkwork-*` 客户端组件、`sdkwork-*` Host/Bundle 包、内置插件、IAM/OEM 品牌清单、AI学伴 图标与标语、`aidaxuesheng.com` 域名族、桌面端打包与发布车道均不受合并影响。全部 550 个 release 成员版本与一方自定义插件 `@sdkwork/dsh-mcp-connector` 统一为 `0.4.1-alpha.2`。

### 增量同步（`2328d794efd` → `69d86fbee0f`，11 个提交）

* **上游合入**：以真实双父 merge 同步 `sdkwork-birdcoder2` 的 11 个提交（完整保留上游提交历史、提交消息与源码注释）——对话输入历史与 Markdown 编辑器链接处理重构（`aff0b0bd8ab`）；`open-libs` provider 元数据与生成端点目录（`providerBaseUrls` / `modelGatewayEndpoints`）在账号、LLM、搜索、模型设置与图像/音乐/视频/语音模型预设中的消费，以及生成的 GitHub raw 基址与 DeepSeek 端点常量（`76b0488186a`、`b50cc98dc6a`、`7931e5163ca`、`f1809fe874b`、`9d88403d6ca`、`3a5774f4ee2`、`1d7607b1ec0`、`91a3c92a24a`）；嵌套子模块同步（`11138f16284`）与上游整合合并（`69d86fbee0f`）。
* **冲突裁决**：仅 3 处冲突——`plugins/ds-harness-remote`、`plugins/sdkwork-OpenMausBot` 子模块 gitlink 推进至远端 `main` 最新（`4a4e29fbf`、`58a866c9b`）；`plugins/dsh-ui-usage-billing` 保留本仓库更新的 `7d80037de`（上游 `8ca26b1b` 的后继提交，不倒退）；`specs/open-libs-exceptions.json` 保留本仓库版本。自动合并的 `packages/host/sdkwork-oem/src/config.ts` 同时保留本仓库 OEM 品牌默认值与上游 `MODEL_GATEWAY_ENDPOINTS.DEEPSEEK_API_ORIGIN`；`apps/desktop/package.json` 保留 `productName: aidaxuesheng`；模型设置文案保留 fork 副本并采用上游生成端点常量。
* **fork 能力保留**：`sdks/sdkwork-birdcoder2-app-sdk/AGENTS.md` 恢复 fork 的 `SDKWORK-OPEN-LIBS-STANDARD` 标准块（上游 `aff0b0bd8ab` 删除），与 billing pin 一起登记于同步锚点 `modifiedByFork`；AI学伴 品牌、`aidaxuesheng` ASCII 身份、`aidaxuesheng.com` 域名族与全部 `ui-sdkwork-*` / `sdkwork-*` 自定义组件不受合并影响；仅删除上游自身移除的 1 个测试文件（`composer-history.client.spec.ts`）。
* **版本与依赖**：版本保持 `0.4.1-alpha.2`（上游 tag 未推进，`verify-version-sync` 一致）；41 个 SDKWork 兄弟仓库 pin 刷新至各自远端 `main` 最新（44 个 pin 双处逐项一致）；4 个子模块与远端 `main` 对齐（`dsh-better-sidebar` `ede7f7dc`）。
* **核验**：同步锚点推进至 `69d86fbee0f`，`scripts/sync-upstream.sh verify` 全部门禁通过；本 CHANGELOG 仍仅保留当前版本 `0.4.1-alpha.2` 一节，不叠加历史版本。

### 上游同步要点（`c66d095128` → `361c7c02f1`，380 个提交）

* **新增功能**：右侧栏代码编辑器支持在预览中编辑 UTF-8 文本（未保存标记、保存中状态、失败提示与外部改动覆盖确认，新增 `workspace-files` 条件写入 `writeBytes`）；永久删除会话贯通 Workspace Controller API、会话菜单（危险项与确认弹窗）、会话所有者清理以及侧栏/搜索/最近视图过滤，关闭未使用的附会话时一并删除；对话输入框支持展开按钮与自适应高度/折叠稳定性；`web_search` 新增图片搜索并默认使用 DeepSeek Search API；聊天与 Markdown 远程图片经由显式 `hostId` 代理，并在执行主机确定前暂缓展示；Cordis 引入 Fiber 生命周期与 `Component` 类型、`ctx.get()` 服务定义位置修正、`ctx.use()` 替换已废弃的 `ctx.plugin()`，vendored Cordis/Cosmokit/Element/HMR/IM 等包升级至 4.3.1-alpha.3 系列。
* **体验优化**：消息气泡按可见文本拟合宽度并保留空白、单次范围测量长文本、画面内折叠批次不再启动行过渡；图片搜索结果与 `read_image` 图片可在折叠/展开的程序调用行内预览；Workspace Changes 复用私有 Git 索引并限定检查路径的 `git add`；移除会话后自动打开该 Workspace 的新会话页面；对话、代码查看器与时间线多轮交互与键盘细节打磨（Windows 下 `Ctrl+Shift+Z` 重做、输入法替换范围、停止归档弹窗描述与按钮可见性）。
* **问题修复**：修复 Windows 输入法选区替换与组合输入、Electron 关闭含 `beforeunload` 确认页面被静默拦截、CUA Windows 激活与 `ctx.use()` 迁移；`session-persistence-jsonl` 在关闭期间开始的 `session/flush` 正确收敛；`session-controller` 仅发布时间线最新一次释放；会话追加先校验候选事件再提交日志；HMR 配置刷新失败事件与根关闭期间的重组中断处理；PTC/CUA 图像结果类型、调度任务类型跨 SDK 共享，以及 Web 端图片搜索源、会话图片附件 id 匹配与纯文本模型图片提示等修复。
* **依赖与工具链**：编辑器 Lexical 升级到 `0.54.0`（补丁文件同步更名 `patches/lexical@0.54.0.patch`）；CI 在 Linux 与 Windows 通过既有作业预发布并复用 pnpm store 缓存；`ui-code-viewer`/`ui-primitives`/`ui-chat`/`ui-conversation` 样式与组件 catalog、日志与持久化文档随源码重新生成。

### 本轮 Fork 合并与保留（`eb859a0fde` → `2328d794efd`）

* **品牌与自有组件**：完整保留 **AI学伴** 产品名、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng` / `com.aidaxuesheng.app`、`aidaxuesheng.com` 域名族、`aidaxuesheng://auth/callback` OAuth 回调、AI学伴 图标与标语（`BirdLogo` / `BirdWordmark` / `favicon.png`），以及全部 `ui-sdkwork-*` / `sdkwork-*` 自定义组件、内置插件与桌面端打包/发布车道；上游新增的 `com.sdkwork.birdcoder2` 标识、`birdcoder.com` 拓扑域名与 Open Libs 标准块均未覆盖本仓库 OEM 内容，并补齐上游新增字段（拓扑保留 `SDKWORK_OEM_NATIVE_APP_ID=com.aidaxuesheng` 等 OEM 值，`agent.workflow.json` 保留 `AI学伴` / `sdkwork-ai/sdkwork-aidaxuesheng` / `aidaxuesheng`）。
* **冲突解决**：42 个冲突文件逐项双向合并——10 个 `etc/topology/*.env` 保留 `aidaxuesheng.com` / `AI学伴` / `com.aidaxuesheng` OEM 绑定；3 个 `agent.app.config.json` 保留本仓库 OEM 标识；19 个 `AGENTS.md` 的 Open Libs 标准块与本仓库已落地的同款标准去重（`packages/AGENTS.md` 代码规范条目采用上游新的 Cordis 服务访问约定）；`packages/client/ui-sdkwork-feedback/package.json` 融合本仓库 OEM 反馈端点描述与上游 `0.4.1-alpha.2` 版本行；`packages/client/ui-conversation/src/client/locales.ts` 保留本仓库俄语本地化措辞并补入上游输入框展开/折叠相关新键，设置项文案采用上游新副本；`packages/extensions/cordis-client-runner/src/client/slot-catalog.ts` 由源码重新生成；`agent.workflow.json` 与 `scripts/sdkwork-sources.manifest.json` 取上游后统一推进 pin；4 个 `README.i18n.yaml` 双语配对哈希在文档合并后重算。
* **上游 fork 侧能力同步**：上游 `sdkwork-birdcoder2` 在本区间的知识与体验修复随合并进入——`ui-sdkwork-workspace-row-menus` 会话删除接线与 `WorkspaceRow` 删除态行状态传递（`4a2df4a3`、`2328d794`）；专家子系统对齐上游 `ctx.get()` 单参数签名（`2c134e37`）；知识库 OKF 答案归属与搜索告警提示（`be3d27c6`）；桌面打包 pnpm 改由宿主 Node 24 运行（`5814ace6`）；`pnpm run prod` 云端在线开发部署脚本（`b5f9512b`）；Open Libs 集成规范（`d3410b2e`、`4d9116a4`）；合并后 Fiber 生命周期测试迁移（`4a6ce3c4`）；市场与专家测试补齐（`b80e55ea`、`80a7088f`）。
* **本仓库同步前本地改动**：先提交并推送本地 `fix(markets,desktop)`（`984268b7`）——Connectors 页签探测只在连接器自身 JSON API 应答时落定，路由尚未挂载的 `405`/`401`/`503`/`5xx` 在有限窗口内重试，通知落定后新订阅者会再次探测；桌面开发启动器拒绝落在任何品牌端口块内的继承 `DSH_DESKTOP_HOST_WEB_PORT` 并绑定本通道端口。
* **版本一致性、兄弟库依赖与子模块**：全部 550 个 released manifest 与自定义插件 `@sdkwork/dsh-mcp-connector` 统一为 `0.4.1-alpha.2`（`verify-version-sync` 全绿）；`scripts/sdkwork-sources.manifest.json` 与 `agent.workflow.json` 的 44 个 SDKWork sibling pin（41 个 pnpm workspace 兄弟库 + 3 个 Rust 兄弟库）全部推进/确认为各自远端 `main` 最新提交（本轮 `sdkwork-iam`、`sdkwork-cloudrouter`、`sdkwork-drive` 进一步推进）；四个子模块 gitlink 同步为各自远端 `main` 最新提交：`ds-harness-remote`（`4ccdb3be`）、`dsh-ui-usage-billing`（`7d80037d`）、`sdkwork-OpenMausBot`（`9b06b48b`），`dsh-better-sidebar` 保持最新 `ede7f7dc`。
* **同步核验**：核对 upstream `dsh-v0.4.1-alpha.2` 变更，确认代码编辑、会话永久删除、输入框展开、图片搜索与远程图片代理、消息气泡拟合、Cordis Fiber/`Component` 迁移、Lexical 0.54、Windows IME/CUA 修复等核心能力均已合入；`scripts/sync-upstream.sh verify` 逐项核验删除审计、上游未触碰文件字节一致、品牌契约、sdkwork 表面、OEM 身份/域名族/绑定/拓扑/客户端环境门禁与版本族；同步锚点推进至 `2328d794efd` / `birdcoder-v0.4.1-alpha.2`；本 CHANGELOG 仅保留当前版本 `0.4.1-alpha.2`，不叠加历史版本条目。
* **校验说明**：优先保证上游代码与 fork 功能完整合入，编译与测试差异在合并完成后按既有迭代流程收敛。
