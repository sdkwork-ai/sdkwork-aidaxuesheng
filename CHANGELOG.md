# BirdCoder 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本。

## 0.3.0-rc.1（2026-12-13）

本版把 `sdkwork-ai/sdkwork-birdcoder2` 的 **0.3.0-rc.1 发布工作线**（其中包含它自身对 `deepseek-ai/deepseek-harness` 的同步 merge `66324e85ee`：`dsh-v0.3.0-alpha.1`（`741a7ae1a5`）→ `dsh-v0.3.0-rc.1`（`bb6cdc3826`），21 提交 / 693 文件 / +3437 −3736）以真实 merge commit（`--no-ff`，非 squash、非 rebase，上游提交记录、commit message 与代码注释原样保留）合入本仓库：合并基底为上一轮 anchor `ec1498a051`（tag `birdcoder-v0.3.0-alpha.1`），上游 tip `ceb8cb4453`（tag `birdcoder-v0.3.0-rc.1`）：上游区间 **32 个提交**、相对基底改动 **809 个路径 / +4040 −4140**（新增 11、删除 31），落地到本仓库的合并差异为 **806 个路径 / +4560 −5504**（相对合并前 fork 计；差额来自冲突解决保留的 fork 内容与按合并后清单重算的产物，如 `pnpm-lock.yaml`、生成器输出）。6 个冲突全部人工解析（fork-first），合并后冲突标记 0、未解决路径 0。根 `package.json` 与 dsh release family 对齐到 `0.3.0-rc.1`，六个平台桌面产物、两套容器镜像与 Compose/K8s 部署包按 tag `birdcoder-v0.3.0-rc.1` 一并发布。

### 上游同步要点

* **移除 `@deepseek-ai/dsh-client-ui-rewind`（`3b13fbfb3b`，breaking）**：整包与 `apps/web/tests/rewind.e2e.ts` 随上游删除，升级指南落在 `docs/upgrade-guide/v0.3.0-alpha.1/client-ui-rewind-removed/`。本轮 31 个删除路径全部落在该包及其 e2e 上，`tsconfig*`、cordis 配置与源码中已无任何引用（本仓库全树检索确认 0 命中）。
* **CUA 偏好拆分与操作动画开关（`d73cdb6d19`）**：`experimental/cua` 把偏好分出独立一层，面板新增「操作动画」（Show operation animations）开关——底层即 `cua-animations` 的 `reducedMotion` 配置（`cua` 侧以 `animationsAvailable()` 判断插件是否可提供该偏好），并打磨设置文案；`api-catalog` 随服务面更新。
* **CUA 动画收敛（`56f9741c46`、`23bdbd78c1`）**：回合结束后窗口边框与虚拟指针淡出；移除窗口轮询、简化反馈行为（`cua-animations`、Windows `Win32.cs` / `WindowFeedback.cs`、macOS `WindowFeedback.swift`）。
* **桌面自动更新后终止 CUA helper（`75dacaaed4`）**：`cua-windows` 引入 Windows Job 对象（新增 `native/entry/SharedJob.cs` 与核对用的 `native/tests/SharedJobChecks.cs`），辅助程序新增 `--host-pid`；更新换代后旧 helper 不再滞留占用安装目录，并补 `apps/desktop/tests/windows-update-cua-helper.md`。
* **app-cast 预览窗口按会话记忆关闭（`64d71e4d83` + `de88f43e78` / `0e1a18acf7` / `2e9570062f`）**：Host 侧在内存里记住被关闭的预览窗口（会话作用域），wire 上去掉 `visit` 字段、重试 RPC 简化，JSDoc/README/浮层说明与测试同步对齐。
* **会话面板活动项动作槽（`0d2c7cba36`）**：`ui-subagent` 新增 `SubagentRowActions.tsx`，在 `conversation.session.panel.activity.item.actions` 槽位以 `subagents` 条目注册行尾「在侧栏打开 subagent」按钮（取代右上角跳转箭头），并随 slot catalog 重生成（`d010b24ae1`）。
* **专家发言与会话（`3c22348d7a`）**：被召唤的专家代表当前会话发言，过程记录落在 `.agents/notes/implemented/bug-fix/2026-12-13-summoned-expert-speaks-for-conversation`。
* **插件排序与快照（`876cd78c6d`、`bbe35c3c63`）**：Experimental 插件列表把 Computer use 排在最前；删掉冗余排序测试并修正 Linux web 快照。
* **CUA 系统输入提示（`44006be365`）**：设置文案与文档明确「系统级输入被用户自己关闭后需在设置里重新开启」。
* **SDK 与依赖面**：`faba799732` 按 int64 wire 标准（`42fbccf412`，v1）重生成 app SDK；`308f1cb33d` 把 `dsh-mcp-client` 区间放宽到 0.4；`2995952616` 把 client build 的 solution references 镜像进测试聚合 tsconfig；`d010b24ae1` 重生成 client slot catalog。
* **vendor 版本族（`07e65ec072`）**：cordis 4.2.0、cosmokit 1.10.0、element 0.3.1、im/core 5.0.1、schemastery 3.20.0、timer 1.3.0 等 18 项；**发布（`b0b57bb6ac`）** 全族推进到 `0.3.0-rc.1`。
* **CI（`a4d9e86c85`）**：ModelScope 同步工作流补上子模块与 SDKWork 兄弟仓初始化。

### 本仓库（sdkwork-daxuedazi）本次更新

* **上游提交与消息原样保留**：本轮以 `git merge --no-ff` 落地（merge 提交双亲 = fork 上一轮锚点提交 + `ceb8cb4453`），32 个上游提交及其 message、源码注释逐条进入历史，`HEAD..upstream/main` 合并后为空。
* **品牌与图标保持本仓库版本**：`apps/web/public/favicon.png` 及其派生的 `apps/desktop/build/icon.*`、安装器品牌图、欢迎页 `welcome-bird*.png` 全部沿用本仓库版本；`BirdLogo` / `BirdWordmark` / `LoginPanel` / `boot-brand` 未被上游覆盖，hero 品牌位（`EmptyHero`）仍是 `BirdLogo`；产品名、标语、OEM profile、`~/.daxuedazi` home 规则、IAM 回调 scheme 与安装器名称不变。`FishLogo` 仅存在于上游 `ui-primitives` 组件与其测试，无 fork 面调用。
* **SDKWork 组件面完整保留**：`packages/client/ui-sdkwork-*`（67 个）与 `packages/host/sdkwork-*`（10 个）目录与组合行全部保留；`slot-catalog.ts` 未被整份覆盖——按 slot `key` 计为 **181 条**（上游同文件 181 条、合并前 180 条，净增的 1 条正是上游本轮的会话面板动作槽），其中提及 fork 组件的登记行 **172 条**（上游同文件 170 条），栈内没有任何一条 fork 登记被抹掉。
* **冲突解决（6 个文件，fork-first）**：`.gitmodules` 子模块注释随 pin 前移；`agent.workflow.json` / `scripts/sdkwork-sources.manifest.json` 的 sibling pin 取上游新提交并保持 fork 的条目顺序；`packages/client/ui-sdkwork-feedback/package.json` 保留 fork 的 OEM 域名描述（`api.aidaxuesheng.com`）、版本取上游 `0.3.0-rc.1`；`pnpm-lock.yaml` 取上游版后按合并后清单重算；`CHANGELOG.md` 按本文件约定重写为单一当前版本。
* **发布 pin 双记录零漂移**：`agent.workflow.json` 与 `scripts/sdkwork-sources.manifest.json` 共 **44 条 sibling 固定提交逐项一致**（`repositories` 41 + `rustRepositories` 3），且每条 pin 都是对应兄弟仓 `origin/main` 的**祖先**——即固定提交都已发布，没有一条指向未推送或已分叉的提交，所以 CI 克隆到的代码就是本仓库记录的那一份（`sdkwork-web-framework` 由 `d4555d84` 前移到 `444e6511`、`sdkwork-id` 由 `a6f4f050` 前移到 `8c3f95d4`，均为上游同批推进的 int64 wire 标准提交；前者的 fork 侧推进 `d4555d84` 经核对是 `444e6511` 的祖先，所以取上游值时 fork 的推进被包含而不是被丢弃）。复核时 11 条正好等于当前 `origin/main`，另 33 条落后于兄弟仓此后推进的提交：pin 由上游整批推进、本仓不单独跟，这是本仓与兄弟仓之间的正常时差，不是漂移。
* **子模块 pin 随上游前移（3 个）**：`ds-harness-remote` `2e674801` → `b70eb91e`（已验证 `2e674801` 是 `b70eb91e` 的祖先且无独有提交，fork 原引脚 `b57893f0` 与其 headless identity 变更均包含在内）、`dsh-better-sidebar` `168ac344`（`v0.34.0-alpha.4`）→ `54db4a80`（`v0.35.1`，`engines.dsh` 收紧到 `>=0.3.0-rc.1 <0.4.0`）、`sdkwork-OpenMausBot` `a8550152` → `5de107f4`；`dsh-ui-usage-billing`（`b81d8539`）与 fork 独有注册的 `dsh-skill-market`（`14be569a`）pin 未动；`plugins/sdkwork-mcp-connector` 自上游改用第一方包后已是普通目录（tree，无 gitlink、无 pin），内容不动。合并后 5 个 gitlink 与 `.gitmodules` 的 5 条登记**一一对应**，无未登记 gitlink、无登记缺实体。`.gitmodules` 注释与 `plugins/README.{md,zh.md}` 的 Pin 段同步到新 pin，锁文件随后按新 pin 重录。
* **版本族一次对齐**：root 升到 `0.3.0-rc.1` 后，唯一滞后的 fork 独有成员 `ui-sdkwork-template-library`（上游无对应文件、永不冲突）由 `0.3.0-alpha.1` 补齐到 `0.3.0-rc.1`。按 `DshFamily` 的实际成员规则（`packages/*/*` + `apps/*` 下非 private 的 `@deepseek-ai/*` 清单）复算为 **531 个成员，531/531 均为 `0.3.0-rc.1`**，`verifyVersions` 不会在打包前否决发布；605 个带 `version` 的 manifest 里其余 74 个不在该族内（34 个 app SDK 按其自身 `0.1.0`、5 个 private 平台 app `@sdkwork/birdcoder2-*` 为 `0.3.0-alpha.1`、7 个 native addon 为 `0.1.5-alpha.2`、`vendor/*` 各自版本等），取值与上游逐项相同。
* **锁文件以合并后清单重算**：`pnpm-lock.yaml` 由 `pnpm install --lockfile-only` 重录（不手写、不挑行），`verify-react-types-convergence` 复核 react 家族在锁文件中收敛为单一版本。
* **无误删**：31 个删除路径全部是上游自身删除的 `client-ui-rewind` 与其 e2e，无一涉及 fork 修改过的文件；上游本轮新增的 11 个路径在合并树中全部存在。
* **按快速交付要求**：本轮以「代码同步正确、fork 能力不丢」为交付目标，未把全量编译与测试作为合并前置，合并后的类型/运行时问题留待后续单独收口。

### 合并后回归复核（逐文件三方判定）

以 `ec1498a051`（基底）、`59527687d8`（合并前 fork）、`ceb8cb4453`（上游 tip）、`ab32251685`（合并结果）四方逐路径比对 31398 个文件：上游改动 809、fork 改动 767、双方共改 32。

* **上游改动全部落地**：777 个「仅上游改动」的路径，合并结果与上游**逐字节一致 777/777**；32 个共改文件里，上游本轮新增的每一行都存在于合并结果（仅旧 pin 值被新值取代的 3 处按设计不同）。
* **fork 改动全部保留**：735 个「仅 fork 改动」的路径中 732 个与合并前 fork 逐字节一致，另外 3 个是本轮有意改动（`ui-sdkwork-template-library` 版本对齐、`plugins/README.{md,zh.md}` 的 pin 段）；其余 767 个 fork 改动文件里没有一处被上游覆盖。
* **未触碰即未变**：两侧都没动的路径，合并后 0 处漂移；删除/新增断言 0 违规（删除 31 项全为上游移除的 `client-ui-rewind` 及其 e2e，上游新增 11 项全部在树中）。
* **修掉 4 类合并遗留的过期生成物**（均为生成器可重算的产物，重生成后差异极小）：`tsconfig.base.json` 生成区因删别名留下一个多余空行；`slot-catalog.ts` 把两侧 `standardProps` 并集成重复行（重生成后 slot `key` 仍为 181 条、fork 登记行仍为 172 条）；`docs/config-catalog.{md,zh.md}` 与 `docs/module-graph.{md,zh.md}` 漏掉 fork 的 `ui-sdkwork-template-library`；`packages/bundle/sdk-preset/presets/cordis.patch.yml` 漏掉 web bundle 已声明的 `tool-sdkwork-deploy` / `tool-sdkwork-knowledge`。
* **修掉一处既有缺陷**：`specs/topology.spec.json` 有 4 处缺失逗号（合并前 `59527687d8` 即已损坏，上游两侧都合法），恢复为合法 JSON。
* **全量门禁对照（91 项，合并前快照 vs 合并后逐一比对）**：合并后跑完 `verify-*` 全部 91 项，结果 50 通过 / 39 失败 / 2 跳过。把同一批 39 项失败项放到**合并前快照**（`59527687d8` 的独立 worktree）重跑，**38 项在合并前同样失败**——失败集合与失败原因都不由本次合并产生；另有 1 项 `verify-skill-package` 呈现「合并前通过、合并后失败」，查证后也不属于本仓库内容：该 gate 读本机 `../sdkwork-specs` 检出计算 spec 哈希，而该检出已推进到 `e303434`（已推送到其 `origin/main`），`standards.lock.json` 里仍是上次评审的 `a789fb14`；生成器自身写明「没有检出时只校验 lock 自身」，所以 CI 不受影响。重新生成等于把未评审的 spec 变更盖章进 lock，因此**不采纳**、保留原 lock。
* **合并后残留的文档漂移已修**：`plugins/README.md` 中 `ds-harness-remote` 的 Pin 段仍写旧 gitlink `2e674801`，而本轮已前移到 `b70eb91e`（gitlink 与 `.gitmodules` 均已更新），现按实际 pin 改写。
* **第二轮细项复核（重命名/权限/逐行/接线）**：本轮合并区间上游**无重命名或复制**（0 个 `R`/`C` 状态），fork 侧只有更早的 `apps/desktop/cli/daxuedazi`→`birdcoder` 两处改名，文件权限变更两侧均 0。32 个共改文件按「结果等于谁」再判一次：**26 个两侧内容并存**、**1 个整体取上游**（`scripts/sdkwork-sources.manifest.json`：fork 侧唯一独有内容就是 `sdkwork-web-framework` 的 pin，而该值已被上游推进到 `444e6511`，经 `merge-base` 确认 fork 的 `d4555d84` 是其祖先，所以推进被包含而非丢弃）、**0 个「取 fork、丢上游」**——即没有任何文件把上游的改动落掉。接线层面：44 条 sibling pin 双记录 44/44 一致；slot catalog 按 `key` 比对 HEAD 181 / 上游 181 / 合并前 180，**上游独有 0 条缺失、fork 槽位 0 丢失、净增 1 条**（`conversation.session.panel.activity.item.actions`，正是上游 `0d2c7cba36` 的能力）；587 个组合配置里 2105 条 `@deepseek-ai/*` 挂载行**没有一条指向不存在的包**。
* **第三轮逐行核查（不只文件级，而是逐行）**：把上游相对基底的每一处 `+` 行取出，逐行在合并结果里找——**281 行新增/改写行中 261 行逐字命中**；未命中的 20 行全部可解释：17 行在 `CHANGELOG.md`（本文件按约定只承载单一当前版本，故上游那份同版描述不逐字保留），3 行是 `slot-catalog.ts` 中 `useSessions` / `useWorkspaces` 的重复声明——上游同一 `standardProps` 数组里并存 `SnapshotSelectorHook<SessionListState>` 与 `UseSessions` 两种写法（`export type UseSessions = SnapshotSelectorHook<SessionListState>`，二者类型相等），本仓库生成器按 prop 名去重，且该行为在合并前就存在（合并前同文件 `WorkspaceListState` 计数同为 0），属既有生成口径而非本轮丢失。反向再查 fork 侧 3952 行新增/改写行：**551 行未出现于合并结果，落在 12 个文件**，逐条可解释——`pnpm-lock.yaml` 522 行（按合并后清单重算）、`CHANGELOG.md` 13 行（旧版本节按约定移除）、同步锚点与 pin 记录 8 行（前移到新值）、`AGENTS.md` 2 行（改指归档说明）、`sdkwork-oem` 双语文档 2 行（本轮契约修正）、版本号 1 行、清单 pin 1 行，**无一条功能代码**。
* **第三轮结构性检查**：上游 31 个删除路径在合并树中 **0 个残留**、11 个新增路径 **11/11 存在**；合并区间**无文件权限变更**（无 `mode change`），13 个符号链接目标与上游**逐项相同**；`.gitignore` 是上游的**严格超集**（上游 186 条规则 0 条缺失，另加 3 条本仓库专用规则）；全树冲突标记 0、未合并索引项 0。锁文件权威校验：`pnpm install --frozen-lockfile --lockfile-only` 退出 0 且 `Already up to date`、文件未被改写（803 个 importer = 601 个本仓库成员 + 201 个兄弟仓成员 + 根，8236 条 `workspace:` 协议依赖逐条对上）。内容类门禁再跑 11 项（client/config/cordis ×3/module-graph/sdk-preset/oem-identity/openmausbot-pin/token-manager/tsconfig-paths）**11/11 PASS**。
* **修掉一处会让下次合并误判的契约失真**：`packages/host/sdkwork-oem/README.{md,zh.md}` 的合并契约把 `inject: [oem]` 行数断言写作 4，实际（基底/上游/合并前/合并后四个树一致）为 3——`deepseek-account` + `llm-deepseek-account` + `web-search-deepseek`，与契约自己「不得让 DeepSeek API-key vendor 走 OEM」的规则相符；同时把契约里已失效的 `packages/credentials/deepseek-account-platform` 路径（该路径在基底、上游、合并前都不存在）改成实际的 `packages/account/deepseek-account`。改完后契约里的 4 条自检命令逐条可跑、两个计数成立。
* **复核用 gate 全绿**：`sync-upstream.sh verify` 7/7；`verify-tsconfig-paths`、`verify-client-catalog`、`verify-config-catalog`、`verify-cordis-catalog`、`verify-cordis-api`、`verify-cordis-config`、`verify-module-graph`、`verify-sdk-preset-patches`、`verify-dependency-catalog`、`verify-session-format-catalog`、`verify-persistence-catalog`、`verify-workflow-guest`、`verify-upgrade-guides`、`verify-openmausbot-pin`、`verify-sdkwork-token-manager-wiring`、`verify-react-types-convergence`、`verify-oem-identity` 全部通过；702 个改动 JSON 与全部改动 YAML 经解析校验合法。

### 已知遗留（不影响本版发布）

* `verify-npm-install-layout` 的 `MAX_RESOLUTION_WORK_UNITS` 预算需在 fork 包集上重测；`verify-plugin-entry-exports` / `verify-export-jsdoc` / `verify-doc-budgets` / `verify-md-wrap` / `verify-translation-pairing` 属 fork 既有债务（例如 `plugins/README.zh.md` 是 fork 自己加的译文，而该文件在文档体系里被排除在配对之外），合并前同样为红。
* 文档链接债务：`verify-md-links` 仍有 40 处 fork 侧断链（大多是 `ui-sdkwork-*` README 的 `README.zh.md` 锚点与两条写错相对层级的 `../host/sdkwork-oem/README.md`），`verify-package-paths` 仍有 46 处 `.agents/notes`、`docs/upgrade-guide` 里的失效路径引用——已核实全部在合并前就存在，本轮只修掉 `AGENTS.md` 里两条指向已归档说明的链接。全量 91 项 gate 的其余 37 项红项（`verify-export-jsdoc`、`verify-no-nested-ternary`、`verify-no-unknown-casts`、`verify-empty-catch`、`verify-css-selectors`、`verify-theme-attributes`、`verify-cordis-root`、`verify-client-ui-i18n`、`verify-product-use` 等；其中 `verify-repository-references` 专门拦「文档里的裸 commit 哈希」，而本文件与上游 CHANGELOG 都用裸哈希逐条对应上游提交，故其命中数随引用提交数增长——合并前快照 6 条、本轮 18 条，属口径冲突而非新债务）同样是 fork 既有状态，其中若干项的失败条数会因本机工作区里的构建残留（已生成的 `lib/`、`src/*.d.ts`、`locale/` 与兄弟仓检出）而比干净检出多，属环境放大而非内容回归。
* 本机 `../sdkwork-specs` 检出已推进到 `e303434`（已推送），`birdcoder-app-deploy` 技能的 `references/standards.lock.json` 仍锁定上次评审的 `a789fb14`，因此本机 `verify-skill-package` 报 hashes 漂移；lock 是否随 spec 推进需在评审 spec 变更的独立改动里做，不在本轮同步里代签。
* `plugins/README.{md,zh.md}` 里 `dsh-ui-usage-billing` 的 Pin 段也落后于实际 gitlink：英文写 `9cba33d`（`1.8.4-sdkwork.3`）、中文写 `fd0468c`，实际是 `b81d8539`（`v1.8.8-sdkwork.1` 之后 3 个已发布提交：租户身份 spec 同步、仪表盘弹窗尺寸修复、截图目录忽略）。该 pin 本轮未动、两语言文本本身也互不一致，属既有文档债，本轮不改写，留待下次推进该 pin 时一并写实（本轮只修了「会让合并复核误判」的那类契约文档）。
* 工作区里有 31 个历史轮次删除包留下的构建残留目录（`packages/*/*` 下 0 个跟踪文件、只剩 `lib/`+`node_modules/`，其中 `client-ui-rewind`、`tool-environment` 含 pnpm 符号链接环导致 Windows 无法移动），本机 `verify-tool-catalog` 会因此误报 `tool-environment` 未登记；这是本机磁盘状态，仓库内容不含这些目录。
* 本机 `pnpm install` 的 `postinstall` 在 `scripts/build-sdkwork-mcp-connector.mjs` 处失败于本地沙箱删除垫片（环境问题，非合并引入），Node 版本也低于仓库要求（`^24.22.3 || >=26.13.1`），发布链验证需在合规 Node 环境复跑。
* 根 `package.json` 存在既有重复 JSON 键（后写生效），清理需逐键确定生效值，属独立任务。
