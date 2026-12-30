# AI学伴 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本。

## 0.4.1-alpha.1（2026-12-30）

本版以三次真实双父 merge（非 squash/rebase）把 `sdkwork-ai/sdkwork-birdcoder2` 从 `3f122f07c9` 同步到 `32895235aa`（含上游 `deepseek-ai/deepseek-harness` 从 `0.4.0-rc.1`（`a27af8b272`）到 `0.4.1-alpha.1`（`c66d0951286d8351e85186dc50d660ae2703ba4c`，`dsh-v0.4.1-alpha.1`）的全部 356 个上游提交，三轮合计 393 个提交，完整保留上游提交历史、提交消息与源码注释），并在其上完整保留全部 AI学伴 / SDKWork 扩展能力：`ui-sdkwork-*` 客户端组件、`sdkwork-*` Host/Bundle 包、内置插件、IAM/OEM 品牌清单、AI学伴 图标与标语、`aidaxuesheng.com` 域名族、桌面端打包与发布车道均不受合并影响。全部 549 个 release 成员版本与一方自定义插件 `@sdkwork/dsh-mcp-connector` 统一为 `0.4.1-alpha.1`。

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

### 本仓库（sdkwork-aidaxuesheng）同步更新

* **同步范围**：先提交并推送本地 `chore: sync aidaxuesheng.com access-token matrix and OEM anchors` 及与 `origin/main` 的合并，再以两次真实双父 merge 依次合入 `d01006a3cd` 与 `f1ba90cfc6`，上游全部提交消息、注释与 upstream `CHANGELOG.md` 当前版本要点同步进入本版本，未做 squash/rebase/cherry-pick。
* **品牌与 OEM 规范**：产品名 **AI学伴**、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng` / `com.aidaxuesheng.app`、根域名 `aidaxuesheng.com` 及衍生 `api.aidaxuesheng.com` / `platform.aidaxuesheng.com` / `docs.aidaxuesheng.com`、`aidaxuesheng://auth/callback` OAuth 回调、`BirdLogo` / `BirdWordmark` / `favicon.png` 派生图标、标语与欢迎页资产全部保持本仓库版本；上游的 BirdCoder 图标、标语、域名与 OAuth 注册项未覆盖本仓库 OEM 内容。`etc/oem/aidaxuesheng/` 按 anchor 的 `deletedByFork` 决策保留删除，`etc/oem/birdcoder/config/aidaxuesheng.com/*` 的令牌矩阵与绑定哈希保持本仓库 `aidaxuesheng.com` 值。
* **冲突解决与本地功能保留**：131 个冲突文件逐项双向合并——51 个 `etc/oem/aidaxuesheng/` 删除/修改冲突按裁决保留删除；31 个 OEM 绑定冲突保留本仓库令牌与哈希；18 个 `AGENTS.md` 注入冲突保留本仓库 SDKWork 标准；CI 保留 `DISPATCH_RELEASE_TAG`、修复条件与 `setup-sdkwork-siblings`，同时吸收上游 `OEM_DOMAIN` 回退、`SDKWORK_OEM_DOMAIN` 注入、`&upload-results` 与 `macos-15-intel` 矩阵；`apps/desktop/scripts/dev.ts` 保留品牌多车道端口/主目录并吸收上游 `arch` 检测、`prepareDevelopmentElectron` 焦点补丁与 `installationDirectoryEnvironment`；`pack-container.ts` 保留 `containerBundleDirectory` 并吸收上游 `resolveOem`；`agent.app.config.json` 保留 OEM 回调并吸收新增 localhost 回调；`SettingsMenuRoot.tsx` 吸收企业席位 `Tooltip` 并保留 OEM 设置菜单形态；`remote-default-responses.ts` 合并本仓库 bonus 默认响应与上游 `accountNotifications/*` 重命名；`ui-agent-preset` / `ui-conversation` 本地化采用上游新文案；`pnpm-lock.yaml` 按合并后源码重新修复对齐；双语配对哈希已重算。
* **本轮增量冲突裁决**：`d01006a3cd..f1ba90cfc6` 的 5 个冲突逐项双向合并——`build-openmausbot-payload.ts` 采用上游 Vite UI 构建与 `build:server`（规避子模块 TypeScript 7 的 `noEmit` 测试类型检查）并保留本仓库 6 GB 堆上限，同步更新对应测试；`skeleton.client.spec.tsx` 保留 **AI学伴** 首页标语「帮助大学生成长与实现梦想」与无预览徽章；`api-proxy.ts` 保留本仓库 `select()` 注释；`ds-harness-remote` 取上游 `b897e32c`；`pnpm-lock.yaml` 取上游后按本仓库工作区与子模块指针重新生成。其余上游改动（Markdown 编辑器、Blob 预览、布局/CSS 修复、目录重生成、OEM 令牌矩阵与拓扑）完整合入。
* **版本一致性与子模块**：全部 549 个 released manifest 与一方自定义插件 `@sdkwork/dsh-mcp-connector` 统一为 `0.4.1-alpha.1`，`verify-version-sync` 全绿（`dsh release members must share one version`）。四个子模块全部对齐上游/远端 `main` 最新提交并更新 gitlink：`ds-harness-remote` (`08fda789`)、`dsh-better-sidebar` (`ede7f7dc`)、`dsh-ui-usage-billing` (`8ca26b1b`)、`sdkwork-OpenMausBot` (`93900490`)，均无未推送提交；子模块本地 `core-js` / `workerd` 构建允许项另存于 `sdkwork-OpenMausBot` 的 `fork/aidaxuesheng-allow-builds` 分支并已推送，不干扰与上游的 gitlink 对齐。
* **发布车道修复**：修复 Windows checkout 的 `CLAUDE.md` 符号链接过长失败（转为常规文件）、桌面端 OEM 品牌选择（`aidaxuesheng.com` 绑定 `brands/aidaxuesheng.json` / `com.aidaxuesheng.app`）、OpenMausBot payload 构建堆内存与 Vite 编译、`pnpm-lock.yaml` 过期，以及 Desktop 打包闭包中兄弟工作区包解析；完成 `sdkwork-aidaxuesheng-v0.4.1-alpha.1` 发布（31 个资产，GitHub Latest）。
* **第三轮增量冲突裁决与本地保留**：先提交并推送本仓库 7 个 `ui-sdkwork-*-preview` 组件的本地改动（`5d96a09484`，直接使用 `useBlobBytes` 解出的字节数组，避免重复的 `Blob.arrayBuffer()` 拷贝），再以真实双父 merge `3d07d8abd3` 合入 `f1ba90cfc6..32895235aa` 的 2 个上游提交；2 处冲突（`birdcoder-account/README.md` 与 `README.zh.md`）采用上游 `modelCatalogEnabled: false` 默认值与注释，同时保留本仓库 `https://api.aidaxuesheng.com/app/v3/api/ai/frontend_config` OEM 端点；AI学伴 图标、标语、域名族与全部 `sdkwork` 自定义组件不受影响。
* **同步核验与锚点**：核对 upstream `dsh-v0.4.1-alpha.1` release notes，上游核心能力（自动权限审查、会话模式简化、本地化失败详情、子智能体模型选择、Cordis `ctx.use()` 生命周期迁移、`pi-ai` 1.12.0、`writeText`/`writeBytes` 显式创建模式、桌面与 Linux 沙箱修复、`deepseekAccount` 接口分拆、Markdown 编辑器、Blob 预览，以及本轮构建期模型种子默认保留与子模块推进）均已合入；`scripts/sync-upstream.sh verify` 全项通过（上游未触碰文件与上游字节一致、OEM 门禁与 549 个版本族全绿）；同步锚点推进到 `32895235aa` / `birdcoder-v0.4.1-alpha.1`；本 CHANGELOG 仅保留当前版本 `0.4.1-alpha.1`，不叠加历史版本条目。
* **校验说明**：优先保证上游代码与 fork 功能完整合入，编译与测试差异在合并完成后按既有迭代流程收敛。
