# AI学伴 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本。

## 0.4.0-alpha.1（2026-12-24）

本版把上游 `deepseek-ai/deepseek-harness` 从 `0.3.0-rc.4`（`9e7a095561`）同步到 `0.4.0-alpha.1`（`e018ed8b99`，`dsh-v0.4.0-alpha.1`），并继续合入 `sdkwork-ai/sdkwork-birdcoder2` 至 `08428799e9`（累计 662 个上游提交），完整保留上游提交历史、提交消息与源码注释；本仓库全部 SDKWork / AI学伴 扩展能力不受合并影响：`ui-sdkwork-*` 客户端组件、`sdkwork-*` Host/Bundle 包、内置插件、IAM/OEM 品牌清单、AI学伴 图标与标语、桌面端打包与发布车道均完整保留。全部 release 成员版本统一为 `0.4.0-alpha.1`。

### 上游同步要点

* **LLM 与辅助模型**：`llm-pi-ai` 升级到 pi-ai 1.11.0；`llm-deepseek` 在 finish 块记录响应标识与请求/链路标识；辅助模型支持在 profile YAML 中配置共享与按任务的模型，并新增自动路由预览、按任务隔离的 Loader 行与待定检查共享；标题/翻译等辅助任务默认保持最低 effort。
* **压缩（compaction）**：检查点改为替换全部已应答历史并引用近期对话，新增 `quotePosition`、`includeFailedToolCalls` 与按单次调用指定预算；摘要请求放不下时缩小后重试、连续失败后暂停；引用块按文本记录工具调用与结果并移到摘要之后。
* **会话与 Agent Loop**：新增 `agent.wake`、`session/resumeQueue` 与队列恢复动作（InputBar 主继续按钮）；`agent/request-finish` 载荷重构并抽出 `RequestFinishPayload`；会话持久化跳过 `.dsh-mkdir-*` 暂存目录并容忍项目目录消失；工作目录读取改经 Sessions 服务与投影订阅。
* **客户端与界面**：抽出只读 CodeMirror 的 `ui-code-viewer` 并成为侧栏代码预览唯一实现，统一 diff 高亮与查找/替换行为；PDF 预览改用 PDF.js viewer 组件并新增损坏页提示；`ui-chat` 默认折叠中间回复；插件管理器错误提示与侧栏滚动修复；文档预览包整体重构（`viewer.ts`、`PageNotice`、`WarningNotice`）。
* **桌面端**：新增凭据文档损坏恢复对话框（以“重置并重启”为主按钮，保留备份、重启后一次性提示）；启动时持久化更新通道并确定默认更新通道；更新 feed 读取重试与发布收尾修复；macOS 安装包只随附目标架构的 CUA helper；Windows ARM64 原生打包与更新车道；`desktopTargetPlatform` 统一目标平台/架构解析；OEM 部署 profile 与 brand manifest 兼容性验证、旧版打包壳的 `brands/` 清单回退。
* **CUA 与动画提示**：macOS/Windows 支持相对鼠标移动与窗口/系统输入路由，按 provider 启用用户模拟并统计输入量，审批后聚焦/激活目标窗口；窗口边框提示 pill 与 Agent 暂停状态事件、250ms 边框/胶囊调色板渐变、10 秒自动隐藏、紧凑短文案与低断点。
* **工具与 PTC**：PTC 支持嵌套 sandbox 参数省略与升级继承；移除已废弃的 `agent-tool-presentation` 选择器包；系统提示词工具顺序校验移入服务层；pwsh 与后台任务结果修复。
* **Review Workbench**：新增独立的 PR/Stack 评审生成、文件夹树、按评审人过滤、连续文件视图与 review-workbench 工作流。
* **凭据与启动**：`app-boot` 启动要求凭据入口存在；凭据文档拒绝信息不再泄露文档文本；覆盖全部文档恢复分支；fatal recovery 支持凭据文件定位、备份与重置重启。
* **破坏性变更**：移除子代理结构化输出协议（`subagent`）；移除 `agent-tool-presentation` 包。
* **CI 与发布**：`master` 校验与定时 standby 演练拆分（新增 `ci-standby.yml`）；桌面发布修复通道支持按目标替换（`repair-targets` / `repair-desktop-runs`）、失败作业重试与绿色通道复用；`oem_domain` 成为显式发布输入；ModelScope 镜像改为显式 opt-in；支持从 main 分派 `publish=true` 重打包已发布 release 而不移动 tag。

### 上游增量同步（`c8ab552f55` → `b90faa71da`，656 个提交）

* **工作区与会话环境（project-env-model）**：新增 `session-environment` 包，Session 在加入工作区时记录并按 id 跟随环境，`environment/change` 事件按 id 命名环境；工作区改由 id 标识（schedules、webhooks、renames），每个工作区拥有默认环境与资源目录；新增客户端「编辑工作区」对话框（名称与目录），支持按目录查找多个工作区；`workspace-controller` 的 View 同时按环境记录日期。
* **辅助模型与模型选择**：插件页可配置辅助模型默认项与按任务覆盖，主/辅助模型成对展示、下拉菜单选择并支持按修订保存与加载失败恢复；Host catalog 提供自动辅助选择预览与每个槽位的推理策略；`pickerGroups` 保留提供方声明的 effort 顺序，连接 WebSocket 发送支持二进制载荷。
* **输出上限与压缩（compaction）**：`fitOutputCap` 下沉到 `LlmRuntime`，请求在窗口内放不下输出上限时调低上限，`max-tokens` 截断补救改在 `agent/request-finish` 判定并去掉 `LlmFailure.cutAtMaxTokens`；输出上限估算函数改为内部实现，调低后的上限随 `max-tokens` 结束原因带出；监听器只处理本实例范围内 Agent 的请求。
* **Agent / Jobs / Cordis**：新增 jobs 解除挂接生命周期与前台命令隐藏、Session 面板显示任务描述；简化 pause 事件与 `agent/paused`，移除 `agentCarrier` 导出；Cordis 监听器选项改为对象形式并同步 vendored Core，补充升级指南；`subagent` 移除 `parentAgentOptionsForDelegation` 并以 Zod 校验持久化子描述符。
* **桌面端与 Windows ARM64**：新增 Windows ARM64 原生打包与更新车道，Windows x64/arm64 工作流拆分，按目标架构选择 pnpm 运行时包并限定安装器路径；接受任意 Windows 构建主机，打包前清理全部 CUA helper CPU；显式 `DSH_DESKTOP_TARGET_ARCH` 选择运行时目录。
* **界面与插件**：`ui-session-panel` 文件夹树末行样式重绘；Forge 以 Git 分支字形绘制分支与 worktree；加号菜单关闭后原位恢复焦点；插件推荐只列出 Plugins 页面实际列出的插件；俄语 UI 文案与插件描述修正。
* **持久化与文档**：新增 `environment/change`、`max-tokens-lowered-cap` 持久化变更记录与快照，刷新 Session 格式参考类型计数；新增 `v0.4.0-alpha.1` 升级指南与 Web Agent GUI 反馈回路复盘。
* **Vendor 发布**：cordis 4.2.2-alpha.3、cosmokit 1.10.2-alpha.3 等 19 个 vendored 包发布到 `alpha.3`。

### 本轮上游增量（`b90faa71da` → `08428799e9`，6 个提交、122 个变更路径）

* **文件选择器与远程文件来源**：`ui-sdkwork-capabilities` 新增 `FilePickerDialog`、`filePickerStore`、`fileSources` 与相关本地化及测试，在输入框「文件」子菜单提供网盘文件与知识库文件两行，通过共享 `shell.overlay` 弹窗浏览、多选并批量加入当前会话。
* **知识库 RAG 范围选择**：知识库行由编写时检索片段改为切换会话级 RAG 范围（`catalog.rag.toggleAll` / `toggleSpace`），支持「全部知识」、多库组合与会话隔离，输入框胶囊展示与清除，供 `sdkwork_knowledge_search` 读取。
* **Collections 页面动作与 Store 增强**：`ui-sdkwork-collections` 新增条目复制（`duplicateItem`、忙碌防重与失败提示）与页面动作/store 增强。
* **知识 RAG、网盘文件与 MCP 连接器**：`ui-sdkwork-knowledge`、`tool-sdkwork-knowledge`、`ui-sdkwork-drive`、`sdkwork-mcp-connector` 等同步上游最新能力；`plugins/sdkwork-OpenMausBot` 子模块跟随上游合并分支。
* **发布脚本**：`scripts/workflow_release_packages.mjs` 与 `container-release.yml` 支持从 main 分派 `publish=true` 重打包已发布版本而不移动 tag；上游 `CHANGELOG.md` 同步了当前版本发布说明与锚点修正。

### 本仓库（sdkwork-aidaxuesheng）同步更新

* **同步范围**：以真实 merge commit（非 squash/rebase，双父为本仓库 `8d2a6e2fc8` 与上游 `08428799e9`）合入 `sdkwork-ai/sdkwork-birdcoder2` 的 `b90faa71da` → `08428799e9` 全部 **6 个提交**、**122 个变更路径**；上游全部提交消息与源码注释原样进入历史。连同前一轮 `c8ab552f55` → `b90faa71da` 的 656 个提交，本版本共同步 662 个上游提交。
* **品牌与 SDKWork 组件完整保留**：产品名 **AI学伴**（英文 **AIXueban**）、品牌 key `aidaxuesheng`、桌面 ASCII 身份 `aidaxuesheng` / `com.aidaxuesheng.app`、`BirdLogo` / `BirdWordmark` / `LoginPanel` / `favicon.png` 派生图标、欢迎页与应用内品牌资产、`api.aidaxuesheng.com` 反馈域名、`aidaxuesheng.com` 域名族全部保持；`ui-sdkwork-*`、`host/sdkwork-*`、`bundle/sdkwork-*` 等 fork 组件零删除；`keptByFork` / `deletedByFork` / `modifiedByFork` 裁决清单随合并结果更新。
* **11 处冲突逐文件双向合并**：
  - `ui-sdkwork-capabilities`（`index.ts`、`rows.ts`、`insertion.ts`、`locales.ts`、`options.ts`、`README.md`、`README.zh.md`、`README.i18n.yaml`、`tests/rows.client.spec.ts`）：以上游文件选择器、远程文件来源与 RAG 范围切换结构为基线，完整移植 fork 的「专家」行（`expertRow` / `expertOptions` / `ExpertsEntry` / `ctx.marketsExperts` 惰性解析、固定三条入口与本地化提示），并保留双语配对记录与专家测试。
  - `ui-sdkwork-collections/CollectionsPage.tsx`：保留 fork 精简后的无标签 UI 与 `removeOpenItem`，同时吸收上游 `duplicateItem` 复制动作、忙碌防重与失败提示。
  - `.github/workflows/container-release.yml`：保留本仓库 `sdkwork-aidaxuesheng-v` / `birdcoder-v` 双 tag 与 `repair` 条件，同时吸收上游 `inputs.publish == 'true'` 从 main 重打包条件。
  - `CHANGELOG.md`：仅保留当前版本 `0.4.0-alpha.1` 一节，汇总上游当前版本同步要点与本轮 fork 更新，不叠加历史版本。
* **同步锚点**：上游同步锚点推进到 `08428799e9`（最新上游 tag `birdcoder-v0.4.0-alpha.1`）；本 CHANGELOG 仅保留当前版本 `0.4.0-alpha.1`，不叠加历史版本条目。
* **校验说明**：优先保证上游代码与 fork 功能完整合入，编译与测试差异在合并完成后按既有迭代流程收敛。
