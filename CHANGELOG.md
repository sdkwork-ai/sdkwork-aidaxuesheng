# AI学伴 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本。

## 0.4.0-rc.1（2026-12-27）

本版把上游 `deepseek-ai/deepseek-harness` 从 `0.4.0-alpha.1`（`e018ed8b99`）同步到 `0.4.0-rc.1`（`a27af8b272`，`dsh-v0.4.0-rc.1`，累计 281 个上游提交，完整保留上游提交历史、提交消息与源码注释），并继续合入 `sdkwork-ai/sdkwork-birdcoder2` 至 `4b26152134`（本轮 `08428799e9` → `4b26152134` 新增 298 个提交），在其上保留全部 AI学伴 / SDKWork 扩展能力：`ui-sdkwork-*` 客户端组件、`sdkwork-*` Host/Bundle 包、内置插件、IAM/OEM 品牌清单、AI学伴 图标与标语、桌面端打包与发布车道均不受合并影响。全部 release 成员版本统一为 `0.4.0-rc.1`。

### 上游同步要点（`e018ed8b99` → `a27af8b272`，281 个提交）

* **会话全文搜索**：新增 `session-search` 契约与 `session-search-sqlite` FTS5 索引，支持标题、正文、思考与工具调用内容搜索；`session/searchStream` 流式分页取代一元 `session/search`，侧栏搜索结果支持悬停卡片、短语/整词/邻近词排序、同步重试暂停与高亮摘要；模型搜索工具统一走 `ctx.sessionSearch`。
* **辅助模型配置**：`@deepseek-ai/dsh-auxiliary-model` 可按任务为标题、翻译、时间线与自动审查选择模型与推理档位（沿用上游 0.4.0 系列配置与升级指南，与上游完全一致）。
* **会话删除与持久化**：新增会话删除注册表（`workspace/session-deleting`、`workspace/session-stop`、`workspace/session-deleted`），持久化新增 `persistenceId`、`capabilities`、`reserveDeletion` 与合并式 `session-persistence/flush` 通知；`session-persistence-jsonl` 读取头改用 `zstdDecompressSync`。
* **压缩（compaction）**：压缩线不再扣除输出上限，窗口剩一成或 32,768 token 时开始压缩；到达压缩线时不再修剪工具结果，直接生成摘要并完整保留工具调用；摘要请求在与最新路由请求同路由时沿用 `reasoningEffort`。
* **客户端命令与输入**：拆分 `client/commands` 服务定义与 `ui-commands` UI 提供方，抽出 `input-trigger` 引擎与菜单；支持候选刷新、自定义引用图标与 `/` 子菜单；侧栏支持后台标签页与侧栏外拖放；设置页支持插件打开指定分区；Team 模式记忆沿用至新会话。
* **Forge 与工作区**：`ForgeService` 拆分为 `status`、`actions`、`code`、`review`、`discussion`、`viewer` 六个领域子服务并统一 `ForgeError`；`workspace-files` 按显式 `hostId` 路由文件与目录操作；工作区支持多本地目录与默认环境。
* **CUA 与 PTC**：CUA 操作说明改为按需经 `cua` 技能渐进披露，支持程序扩展注册与 Windows 按显示器 DPI 的鼠标消息；Windows 应用捕获 helper 随 `dsh-cua-windows` 一起分发，提供方在构建时选择不可变 helper；PTC 运行时统一收敛到 `scoped-repl` 执行模式，系统提示词按工具分节列出 `tools.<name>` 签名。
* **Cordis 与编译器**：迁移 `std:timer`，同步上游 Fiber `signal` / `task()` 与任务卸载等待；TypeScript 7.1 成为默认编译器、TypeScript 6 作为 legacy 回退；强化 Client/Host 类型面隔离与 Cordis Context 声明门禁。
* **性能与样式作用域**：限制窗口宽度、滚动条、焦点环与间距规则的影响范围，新增 sibling selector 样式隔离门禁与按操作统计 restyle 的 benchmark；`ui-code-viewer` 懒加载 CodeMirror 语言包；新增 `typert` API map 声明与调用点导出、PR 预览发布 API map。
* **桌面与 CI**：Windows `app-cast` helper 构建/签名/打包与跨平台 CI 校验；CI master 失败作业自动重试 2 次；打包 smoke 可移植性与凭据诊断改进；移除欢迎通知中写死的 `0.2` 版本号；vendored 家族发布 `0.4.0-rc.1`（cordis 4.3.0、cosmokit 1.11.0 等 19 个包）。
* **破坏性变更与升级指南**：移除一元 `session/search` 端点、`AgentLoop.create`、`agentCarrier`、`parentAgentOptionsForDelegation`、`workflow`/`Ralph` 工具与 `agent-tool-presentation`；`@deepseek-ai/dsh-cua/native-build` 不再导出 `buildNativeExecutable`；`MessageSourceMap` 合并声明来源改为 `@deepseek-ai/dsh-llm/types`；新增 `v0.4.0-alpha.2` Upgrade Guides（std-timer、compaction-pressure-line、session-stop、ptc-scoped-repl、cua-helper-build）与配套迁移说明。

### 本轮上游增量（`08428799e9` → `0ad79cf9d6`，296 个提交）

* **容器发布与修复**：`container-release.yml` 新增 `only-container-image`（仅重建容器镜像车道）与 `repair-container-run`（替换容器镜像产物），支持按目标修复、失败作业重试与绿色车道复用；`scripts/workflow_release_packages.mjs` 对齐上游编译器开关与容器修复路径，并新增 `--rerun-failed` 模式（仅在既有打包 run 上重跑失败作业、保留全部绿色车道，随后校验发布结果与保留限制，适用于仓库/运行时设置修复而非源码变更）。
* **PTC 与插件固定**：`ptc-runtime-node` 构建入口对齐上游 `build` 配置；`pnpm-lock.yaml` 与 `plugins/ds-harness-remote`、`plugins/dsh-better-sidebar`、`plugins/sdkwork-OpenMausBot` 子模块指针同步到上游最新 heads。
* **类型与门禁**：合并后 TypeScript 错误修复与 `client` 测试程序、Cordis Context 声明门禁保持一致；欢迎通知、changelog 与同步锚点对齐上游 `v0.4.0-rc.1` release notes。

### 最终同步收敛（`0ad79cf9d6` → `4b26152134`，2 个提交）

* `release(dsh): align fork release members to 0.4.0-rc.1`：将仍停留在 `0.4.0-alpha.1` 的 86 个 fork 自有 dsh 家族 manifest 对齐到 `0.4.0-rc.1`，使全部 535 个发布成员共享同一版本。
* `chore(sync): finish dsh-v0.4.0-rc.1 sync bookkeeping and version alignment`：按 fork 删除决策移除合并带回的 `ci-python.yml`、`ci-windows.yml`、`release-publish.yml`、`release-vendor-publish.yml`；将全部 546 个 released manifest（含 6 个此前停留在 `0.3.0-alpha.1`/`0.1.0` 的 fork 自有应用与技能包）统一为 `0.4.0-rc.1`；`plugins/dsh-better-sidebar` gitlink 前移至远端 `main` 最新 `3ac8ed81`；上游 `deepseek-harness` 同步锚点推进至 `a27af8b272` / `dsh-v0.4.0-rc.1` 并登记 7 处 `modifiedByFork`；同步当前版本 changelog 的核验结论。

### 本仓库（sdkwork-aidaxuesheng）同步更新

* **同步范围**：以真实双父 merge commit（非 squash/rebase，先 `1d9e873389` 合入 `5b768e7104`，再 `4dd497cd2e` 合入 `0ad79cf9d6`，最后合入 `4b26152134`）合入 `sdkwork-ai/sdkwork-birdcoder2` 本轮全部 **298 个提交**、**2766 个变更路径**；上游全部提交消息、注释与上游 `CHANGELOG.md` 当前版本内容同步进入本版本。连同此前 `e018ed8b99` → `08428799e9` 的同步，本版本共覆盖上游 281 + 298 个提交的历史增量。
* **品牌与自有组件完整保留**：产品名 **AI学伴**、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng` / `com.aidaxuesheng.app`、`BirdLogo` / `BirdWordmark` / `LoginPanel` / `favicon.png` 派生图标、欢迎页与应用内品牌资产、`api.aidaxuesheng.com` 反馈域名、`aidaxuesheng.com` 域名族全部保持；`ui-sdkwork-*`、`host/sdkwork-*`、`bundle/sdkwork-*` 等 fork 组件零删除；AI学伴 欢迎通知同步上游「移除写死 0.2 版本号」的文案改动，仍保留 AI学伴 / AIXueban 品牌名；`keptByFork` / `deletedByFork` / `modifiedByFork` 裁决清单随合并结果保持有效。
* **冲突解决与本地功能保留**：前两轮共 69 个冲突文件逐项双向合并——按 anchor 的 fork 删除决策移除上游带回的 `ci-windows.yml`、`ci-python.yml`、`release-publish.yml`、`release-vendor-publish.yml`（fork 不发布 npm 包且沿用单一 `ci.yml`），保留 fork 的 `SDKWORK_DEPLOY_APPLICATION_ID`、`DSH_SKIP_CUA_HELPER_BUILD`、`rowMenus`、`retainedBy`、`conversation/input-accepted` 与 `sdkwork-capability/*` 事件，同时吸收上游 `session/searchStream`、`useContextMenuOpener`、`CommandPopup`、`util-text-secrets` 与 `util-text-*` 路径映射；本轮 3 处冲突逐项处理：同步锚点合并双方裁决清单并把上游指针推进到 `4b26152134`，`ui-sdkwork-feedback/package.json` 保留本仓库 `api.aidaxuesheng.com` 描述并采用 `0.4.0-rc.1`，`CHANGELOG.md` 仅保留当前版本 `0.4.0-rc.1` 一节并同步上游要点。本轮同步前已推送的本地提交全部保留，包括 `chore(gitignore): ignore leaked windows-signing-stage test scratch dirs`、`fix(desktop): release launcher lock after Electron instance is recorded`、`fix(sync): preserve fork connector copy and restore duplicate state after merge`、`fix(desktop): satisfy exactOptionalPropertyTypes in update config backend spec`，以及文件选择器、知识库 RAG、网盘文件与 MCP 连接器等扩展能力。
* **上游保留项同步**：同步 upstream 当前版本 changelog 记录的已保留本地功能与冲突裁决——`feat(collections): focus composer and route prompts through workspace session picker`、`feat(ui-sdkwork-collections): confirm prompt hand-off with Send and expand session picker`（Send 确认与会话选择器扩展 intact）、`scripts/AGENTS.md` 的 SDKWORK 租户身份标准，以及 `packages/client/ui-input-trigger` 的 React 19 依赖、悬停子菜单测试与上游候选刷新测试并存；`ui-sdkwork` 的 `data-composer-session-id` 输入聚焦锚点与 8 语言品牌标语均保持本仓库版本。
* **版本一致性与子模块**：将 86 个停留在 `0.4.0-alpha.1` 的 SDKWork 发布成员、5 个 `0.3.0-alpha.1` 私有应用、1 个 `0.1.0` 私有 CLI 与一方自定义插件 `@sdkwork/dsh-mcp-connector` 共 **93 个 manifest** 统一到 `0.4.0-rc.1`；上游最终收敛后全部 **546 个 released manifest** 统一为 `0.4.0-rc.1`，`verify-version-sync` 全绿（`dsh release members must share one version`），工作区版本违规为 0。四个子模块 `ds-harness-remote` (`d85af372a`)、`dsh-better-sidebar` (`3ac8ed81`)、`dsh-ui-usage-billing` (`8ca26b1b7`)、`sdkwork-OpenMausBot` (`295f1efa6`) 与上游 gitlink 逐字节一致，SDKWork 自有子模块与各自远端 `origin/main` 一致且无未推送提交。
* **同步锚点**：`sdkwork-ai/sdkwork-birdcoder2` 同步锚点推进到 `4b26152134`（`birdcoder-v0.4.0-rc.1`）；上游 `deepseek-ai/deepseek-harness` 锚点 `a27af8b272` / `dsh-v0.4.0-rc.1`（合并提交 `9d731e77cc`）及 7 处 `modifiedByFork` 差异已随上游同步登记，`sync-upstream.sh verify` 全 PASS；本 CHANGELOG 仅保留当前版本 `0.4.0-rc.1`，不叠加历史版本条目。
* **校验说明**：优先保证上游代码与 fork 功能完整合入，编译与测试差异在合并完成后按既有迭代流程收敛。
