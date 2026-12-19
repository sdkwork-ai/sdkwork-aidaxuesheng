# AI学伴 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本。

## 0.3.0-rc.4（2026-12-18）

本版把 `deepseek-ai/deepseek-harness` 的 **0.3.0-rc.4 发布工作线**以真实 merge commit（非 squash，上游提交信息与注释原样保留）合入 fork，基底 `d87fa15ef2`（`0.3.0-rc.3` 同步点）→ 上游 tip `9e7a095561`（`0.3.0-rc.4`，73 个提交），合并提交 `171577072f`，相对 fork 父提交 2479 文件变更（+53463 −92287）；根 `package.json` 随上游到 `0.3.0-rc.4`，85 个 fork-only 成员版本同步对齐到 `0.3.0-rc.4`（444 个上游成员随上游到 `0.3.0-rc.4`）。

### 上游同步要点

* **执行主机策略与允许主机（`dfafee5fa3`、`dc07fc3f13`、`832c0d3a4f`、`f7eb6fa60f`、`15ea6f1ffc`、`4c046f5b77`、`ff7fcc96fe`、`43c7cca3ed`、`a1aeb8c731`、`607efd66ae`、`ddf57c3c1f`、`6fe41798d1`、`4fd1d53ba3`、`f5cd4c0f9d`、`906ca38355`）**：Session 可记录允许使用的执行主机（`tool-exec-host` → `exec-host-policy`），工具调用按允许主机限制并在越界时给出主机提示；子代理在父 Session 的执行主机上启动本地子代理；仅当 Session 位于 worktree 时拒绝其执行主机；执行主机策略文档与生成目录同步更新。
* **远程工作区文件夹（`a254622122`、`97baf90c63`、`099ca74356`、`1c71852b96`、`f36597a3b1`、`1008a86133`、`7a8ec8a571`）**：侧栏标题栏可添加其他机器上的文件夹，共享地球字形标题动作，连接对话框本地化，失败文件夹与打开尝试保留在添加流程中；`@` 文件候选与 `@` 路径解析按选定执行主机目录读取，`workingDirectory.ensure` 后重新检查执行主机（`0949109fcf`、`92f01b1cc8`、`9f668795a2`、`b5bd03d4f3`）。
* **Installed Plugins 工作区与 Connectors（`1cb475cb40`、`2c4419408e`、`b51c10f5b3`、`c3c60ebf86`、`0444326488`、`d79ca06d13`、`a272f10ba2`）**：插件管理 Installed 工作区重做并集成 Connectors 分区，My Plugins 侧栏可拖拽至 320px，升级后聚焦新插件并记住导航状态，去掉与全局不一致的拖拽把手描边；连接器新增 Antigravity MCP 导入源与滑块式来源切换，键盘焦点来源按钮保持可见（`64f6161e16`、`549f2b1da8`、`dd89c81370`、`1d94bf13c8`、`da6c682dcf`、`6956e7b674`、`45c7f1cb91`、`8cc60049e7`）。
* **工具集精简（`cfe24186a1`）**：移除 workflow 与 Ralph 工具（`packages/workflow/*`、`tool-ralph` 整体删除），工具目录与技能文档同步收敛。
* **共享包编译与类型工程（`6c323533c0`、`c424b200ca`、`20553a6a52`、`a0a5d0b15a`、`a303ddbb7f`、`8de0897840`）**：共享包改为通过各自 Host 与 Client 项目编译（拆分 `tsconfig.host.json` / `tsconfig.client.json`），共享声明与 boot 辅助函数迁移不改编译器项目；API 统一改用声明的服务类型与字面量 bundle 名；会话历史统一经 `session/events` 读取；长注释扫描与模块摘要链接整理。
* **界面与交互（`7ce6b48f36`、`d79ca06d13`、`0444326488`）**：开启智能体团队协作时模型按钮显示 Team 图标；插件侧栏金色快照与语音输入导航记忆期望刷新。
* **桌面、发布与 CI（`e8fe7c1f3b`、`61deb21272`、`6468a9c4ae`、`0b0fec5e2e`、`e993e12c6e`、`40a8f420f6`、`22a4c542a4`、`9822a819ba`、`8cf7820f06`、`d775c59e6c`、`8039a8d2a7`、`140960b16a`、`22a53e17f6`、`9e7a095561`）**：Linux AppImage 开启生产构建与渠道发布，补充 Linux 发布预设与网站上传指引；CI 保留待处理的 macOS 桌面与 CUA helper 构建；修复 `@` 引用远程路径、macOS 包队列与插件管理升级跳转；bash 工具回移可选运行时描述；发布 `0.3.0-rc.4`。

### fork 侧保留与适配

* **品牌与 SDKWork 组件完整**：`packages/client/ui-sdkwork-*`、`packages/host/sdkwork-*`、`packages/bundle/sdkwork-*` 等 fork 包零删除（tracked sdkwork 路径 4365 → 4365）；`BirdLogo` / `BirdWordmark` / `LoginPanel` / `boot-brand`、`favicon.png` 派生图标、桌面品牌文案与安装器品牌资产全部保留；`verify` 品牌契约检查通过。
* **连接器内置视图保留**：上游在 Installed Plugins 重做中删除了独立 `ConnectorPage.tsx`、`ConnectorsTab.tsx`、`ConnectorsTab.module.css`，fork 按 `keptByFork` 决策保留并在新控制器（`CustomServersController`、overlay 打开器、`plugins.section.detail` / `shell.overlay` 注册）之上重写 `ConnectorsTab.tsx`，保留 `connectors.builtin` 槽位、内置连接器页、自定义 server 行与内联编辑器；`ConnectorPage` 仍由 `mount.ts` 在 fork 内置视图下渲染。
* **模型选择器工厂与 Team 图标并存**：`ModelSelect.tsx` 保留 fork 的 `ModelPicker` 可复用工厂与 `afterModel` / `details` / `detail.flyout` 槽位，同时吸收上游 `conversation.input.model.teamIcon` 扩展（`ModelTeamIconOwner`、`renderTeamIcon`、`teamEnabled` 投影），`ModelSelect` 包装层负责槽位渲染并传给工厂；README 双语同步（fork provider 顺序 + 上游 Team icon 段落）并重录配对。
* **专家/市场召唤体验（fork 更新）**：专家与专家团召唤 chip 改为渲染在 composer 工具行 `conversation.input.left`（权限控件右侧），新增 `SummonToast` 失败提示、composer 聚焦与召唤写入串行化；`summon-binding.ts`、`ui-sdkwork-experts` / `ui-sdkwork-markets` README 与 `.agents/notes/implemented/feature/2026-11-30-expert-card-summon` 双语说明同步更新；市场团队卡片改用 `summonButton` 样式并补样式回归用例。
* **工具链与文档（fork 更新）**：pnpm 升级到 `12.29.0`（Dockerfile / Dockerfile.debug 同步），根脚本与依赖收敛、lockfile 刷新；全仓 AGENTS.md 对齐 SDKWORK 租户身份标准 v4；`plugins/dsh-ui-usage-billing` pin 推进到 `9685cac`；`scripts/release/publish.ts` 等发布脚本已回到树中并移出 `deletedByFork`。
* **冲突与构建适配**：39 个冲突文件逐文件解决——`tsconfig.base.json` 合并 fork 别名与上游 `@deepseek-ai/dsh-host-webserver/types`；`packages/context/file-reference/tsconfig.{host,client}.json` 与 `packages/client/ui-settings-account/tsconfig.client.json` 注入 fork 的 `noCheck` / 宽松编译选项并记入 `modifiedByFork`；`ui-layout` / `ui-workspace` 注释冲突取上游并保留 fork Menu seam 说明；`llm-pi-ai`、`ui-cordis`、`pwsh-local` 等取上游；`scripts/gen-cordis-catalog.ts` 保留 fork SDKWork 条目并移除已删除的 `Workflow*` 条目；`dsh-doc/references/packages.md` 合并上游 `dsh-file-reference-local` 行并去重 fork 行；8 组 `.i18n.yaml` 双语配对按合并后正文重录。
* **生成物重算**：按合并后源码重跑 `gen-client-catalog`，恢复被上游生成版覆盖的 fork 槽位目录（含 `connectors.builtin`、`conversation.input.model.afterModel/details/detail.flyout` 等，`slot-catalog.ts` +2629 行）；`gen-cordis-catalog`、`gen-cordis-inspect-catalog`、`gen-tool-catalog` 校验通过；清理上游已删除包残留的未跟踪构建目录（`packages/workflow`、`packages/experimental/tool-ralph`、`packages/experimental/tool-exec-host` 仅含 `lib/`、`node_modules/`）。
* **合并保真修正**：合并提交中误带入的一次性全仓 `npm_config_` → `pnpm_config_` 替换与 `node-half.host.spec.ts` 非空断言清理已还原为上游原文（15 个上游自有文件逐字节对齐上游，修复 `ppnpm_config_` 双前缀错误）；`keptByFork` 补充记录 3 个连接器文件，`modifiedByFork` 补充记录 3 个 tsconfig。

### 合并审计

* **上游保真**：`sync-upstream.sh verify` 第 1/2/3 项通过——本轮 ceiling `9e7a095561` 全部包含（缺失提交 0）、冲突标记与未合并索引 0、相对回滚点删除的 166 个路径无上游仍存在文件；第 4 项上游自有且 fork 本轮未触碰的 24779 个文件中，除 3 个 `modifiedByFork` 豁免的 tsconfig 外全部与上游逐字节一致（修复后由 HEAD 覆盖合并提交）。
* **fork 侧完整**：`keptByFork` 37 条 / `deletedByFork` 25 条 / `modifiedByFork` 15 条与树一致；品牌契约、sdkwork 路径计数检查通过；上游删除的 3 个连接器文件已记录保留决策。
* **发布簿记**：根 `package.json` 版本 `0.3.0-rc.4` 与最新上游 tag `dsh-v0.3.0-rc.4` 一致，本 CHANGELOG 仅保留当前版本一节；85 个 fork-only 成员版本对齐到 `0.3.0-rc.4`。
* **构建与打包修复**：修复合并后 `webserver` / `file-reference` 拆分面引用（14 处 TS6306）、Connectors 内置视图槽位注入类型、模型详情面板测试缺失的 `useProjection`、pnpm 12 双文档 lockfile 解析，以及容器校验中写死的 pnpm 版本；`tsconfig.client.tests.json` 与构建解引用列表恢复一致。
* **依赖与子模块**：44 个 SDKWork 依赖 pin 与 `agent.workflow.json` ref 均已核对为对应仓库当前 `main` HEAD；`plugins/dsh-better-sidebar` 更新到 `v0.35.1`（`4306b053`），其余子模块已在各自主 `main`。
* **域名与安装配置**：根级 `.env.cloud.*` / `.env.standalone.*` 的平台网关、应用入口、IM 与 `SDKWORK_APP_DOMAIN` 全部恢复到 `aidaxuesheng.com` 族，Kubernetes values 的 allowedOrigins 同步收敛；端口、数据目录、数据库 profile、API/IAM 端点仍全部通过安装期环境变量覆盖。
* **本地打包验证**：在 .NET 10 SDK 下完成 Windows x64 未签名 NSIS/zip 打包（`perMachine`、`requireAdministrator`），打包后 CLI/Office/CUA 运行时冒烟通过；`pnpm run build:check`、`typecheck:contracts-ready`、`typecheck:sdkwork-contracts`、`verify-oem-identity`、`verify:container`、`check:client-env`、`check:brand-domains` 均通过。

### 本仓库（sdkwork-aidaxuesheng）本次同步更新

* **同步范围**：本仓库以真实 merge commit `070686078c`（`--no-ff`，非 squash/rebase，双父为本仓库 `20f186f134` 与上游 `c8ab552f55`）合入 `sdkwork-ai/sdkwork-birdcoder2` 的 `0.3.0-rc.4` 线（`e3c52c8458` → `c8ab552f55`，**91 个提交**、**2610 个路径**，含上游对 `deepseek-ai/deepseek-harness` 的 `0.3.0-rc.4` 同步）；上游全部提交、commit message 与源码注释原样进入历史。
* **本地提交先行**：推送 `9e1f0652d8`（全仓 `AGENTS.md` 对齐 SDKWORK 租户身份标准 v4）与 `20f186f134`（同步 44 个 SDKWork 依赖 pin 与 `agent.workflow.json`，推进 `ds-harness-remote`、`dsh-ui-usage-billing`、`sdkwork-OpenMausBot` 子模块 pin，并为 `ds-harness-remote` 补充 pnpm workspace override 与 lockfile）。
* **品牌与图标保持本仓库版本**：产品名 **AI学伴**（英文 **AIXueban**）、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng`、`BirdLogo` / `BirdWordmark` / `LoginPanel`、`favicon.png` 派生图标、欢迎页与应用内品牌资产、`api.aidaxuesheng.com` 反馈域名全部保持；上游对品牌与 OEM 面的改动未覆盖本仓库。
* **SDKWork 自定组件完整保留**：`ui-sdkwork-*`、`host/sdkwork-*`、`bundle/sdkwork-*` 等 fork 包零删除；`ui-sdkwork-template-library` 退役、`etc/oem/aidaxuesheng/` 等 anchor `deletedByFork` 决策保持不变，未删除任何 fork 组件或品牌资产。
* **8 处冲突逐文件解决**：
  - `package.json`：保留 fork 脚本（`check:release-access-token:require-anchor`、`verify-openmausbot-pin`），同时接受上游对 `purge:latest` / `verify-plugin-entry-exports` 的移除。
  - `packages/client/ui-sdkwork-feedback/package.json`：保留 `api.aidaxuesheng.com` 反馈域名描述，版本随版本族对齐 `0.3.0-rc.4`。
  - `apps/desktop-publisher/src/desktop-website-installer.ts`：采用上游 `desktopInstallerFilename`（含 Linux AppImage 与 macOS dmg 映射）与 `contentType`，文件名前缀按本仓库 `resolveBrand().desktop.artifactPrefix` 品牌化，避免上游框架前缀覆盖 fork 安装包命名。
  - `apps/desktop/packaging/README.i18n.yaml`：按合并后的双语 README 重录配对记录。
  - `packages/extensions/cordis-client-runner/src/client/slot-catalog.ts`：保留 fork 的 `connectors.actions` / `connectors.builtin` 等槽位并按合并后源码重新生成目录。
  - `pnpm-lock.yaml`：基于合并后的 `pnpm-workspace.yaml` 与各 `package.json`，使用仓库既有 pnpm 12.29.0 重新生成。
  - `.sdkwork/upstream-sync-anchor.json`：保留本仓库面向 `sdkwork-birdcoder2` 的 `keptByFork` / `deletedByFork` / `modifiedByFork` 裁决清单，并在校验通过后把 anchor 推进到 `c8ab552f55` / `birdcoder-v0.3.0-rc.4`。
  - `CHANGELOG.md`：只保留当前版本 `0.3.0-rc.4` 一节，同步上游当前版更新并补充本仓库更新总结，不叠加历史版本。
* **同步复核（2026-12-18）**：`scripts/sync-upstream.sh verify` 全项通过——上游 ceiling `c8ab552f55` 全部包含（缺失 0）；冲突标记与未合并索引 0；删除审计 166 个路径中无上游仍存在文件被误删；上游自有且本仓库未触碰的 **30782** 个文件逐字节一致（diverged 0）；品牌契约通过（`FishLogo` 仅存于 `ui-primitives`、`BirdLogo` 消费者 11、`BirdWordmark` 官方名称槽 1、桌面窗口图标 3、桌面文案无上游名）；tracked SDKWork 路径 4444 → 4448 未缩减；OEM 品牌身份、域名族、部署绑定、拓扑 env 与客户端 env 门禁全部通过；anchor 推进到 `c8ab552f55` / `birdcoder-v0.3.0-rc.4`，并打本地同步标签 `sync/upstream-c8ab552-20261218`。
* **校验说明**：合并基线的类型与打包债务已在本次发布修复中收敛；本地 Windows x64 安装包、构建检查与发布门禁通过，其余平台由 tag 工作流验证。

### 本次重打包与发布修复（2026-12-19）

* **依赖与子模块对齐 main**：将 `scripts/sdkwork-sources.manifest.json` 与 `agent.workflow.json` 的 44 个 SDKWork 依赖 pin 更新为各仓库当前 `main` HEAD（本地开发继续通过 `pnpm-workspace.yaml` 的 `../sdkwork-*` 相对路径解析，CI/发布由 `setup-sdkwork-siblings` 按 pin 以 git 仓库方式检出）；4 个插件子模块推进到各自主 `main`（`ds-harness-remote` → `59444b52`、`dsh-ui-usage-billing` → `8ca26b1`、`sdkwork-OpenMausBot` → `f451482`、`dsh-better-sidebar` → `4306b053`）。修复 2026-12-19 推送因 `plugins/ds-harness-remote` 子模块指针回退导致的 `ERR_PNPM_OUTDATED_LOCKFILE`（依赖声明与 workspace override / lockfile 不一致），`pnpm install --frozen-lockfile` 恢复通过。
* **安装期配置**：容器与 Compose 部署继续通过环境变量在安装时自定义监听端口与宿主映射（`DSH_WEB_HOST`、`DSH_WEB_PORT`、`DSH_PUBLISH_HOST`、`DSH_PUBLISH_PORT`）、数据与工作区目录（`DSH_DATA_DIR`、`DSH_WORKSPACE_DIR`）、数据库 profile（`SDKWORK_OEM_DATABASE_PROFILE_REF`）、平台/IAM 端点、CORS 与可信主机；`verify:container` 门禁覆盖这些可覆盖项。数据库连接串与 Redis 归属前置的 SDKWork webserver，本镜像不持有其凭据。
* **发布重打包**：从 `main` 对 `sdkwork-aidaxuesheng-v0.3.0-rc.4` 重新打包六个桌面平台与双架构容器镜像/部署包；成功通道复用已有产物，失败通道逐个修复后重新发布 GitHub Release，CHANGELOG 仅保留当前 `0.3.0-rc.4` 版本一节。
