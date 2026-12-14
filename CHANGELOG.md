# AI学伴 更新日志

本文件只记录**当前版本**——`##` 标题就是本次发布打的 tag，不累积历史版本条目；往期条目随各自版本的提交保留在 git 历史里（`git log -p CHANGELOG.md`）。Release notes 只取当前版本这一节，不含历史版本。

## 0.3.0-rc.2（2026-12-15）

本版把 `sdkwork-ai/sdkwork-birdcoder2` 的 **0.3.0-rc.2 发布工作线**（其中包含它自身对 `deepseek-ai/deepseek-harness` 的同步 merge：基底 `bb6cdc3826`（`dsh-v0.3.0-rc.1`）→ 上游 tip `c8511c5561`（`dsh-v0.3.0-rc.2` 发布线），108 个非合并提交 + 38 个 PR 合并，4261 文件 / +20119 −55982）以真实 merge commit（`--no-ff`，非 squash、非 rebase，上游提交记录、commit message 与代码注释原样保留）合入本仓库：合并基底为上一轮 anchor `ceb8cb4453`（tag `birdcoder-v0.3.0-rc.1`），上游 tip `c8511c5561`，上游区间 **130 个提交**、相对基底改动 **4593 个路径 / +35881 −59392**。冲突全部人工解析（fork-first），合并后冲突标记 0、未解决路径 0；`HEAD..upstream/main` 合并后为空，上游 deepseek-harness 的全部修改均已进入本仓库。

### 上游同步要点（deepseek-harness 0.3.0-rc.2 线）

* **pi-ai 适配器升级到 1.10.0（`3ccebaa518`）**：`llm-pi-ai` 适配器与 OAR 运行时同步升级；图片默认像素预算改为显式 `width`/`height` 上限（`7c4d8b6522`、`31571df33d`），缺尺寸时回落 2000 像素（`3a35a9249d`）；DeepSeek 模型列表仅在内容变化时取数（`3e2bf4b845`）。
* **CUA 移出 experimental、`cua-bundle` 退役（`51a46e1545`、`093b701ed1`、`d439d3696c`、`0685b12dad`）**：`app-cast`、`cua`、`cua-animations`、`cua-macos`、`cua-mcp`、`cua-windows` 由 `packages/experimental/*` 迁到 `packages/computer-use/*`；`@deepseek-ai/dsh-cua-bundle` 整包与其导出配置退役，升级指南落在 `docs/upgrade-guide/v0.3.0-rc.1/cua-bundle-retired/`；`cua-mcp` 改为 profile 模板（`#10320`），cua helper 纳入 npm 发布签名（`#10354`）；动画改为拖动先派发、cooldown 延后到保持或滑动之后（`#10356`），投屏面板复用活动应用与句柄图标（`0022f35f8d`、`c1f72300ae`、`3bbe3f92fa`）；Windows 侧补 `toggleMouse` 抬起时释放系统鼠标（`cde7681fa4`）。
* **归档笔记整体迁移（`c98fcba5fb`）**：一切 `implemented/` 决策笔记连同双语对侧迁到 `.agents/notes/archived/`，配套 `.i18n.yaml` 哈希记录随迁，冻结清单按新路径重建；本仓库同步迁移 3 份重叠笔记并修正 AGENTS.md 与 desktop README 的入站链接。
* **退役提交式生成清单（`70896c3252`、`0fc5f3580d`、`20e4a8ec68`）**：`docs/module-graph.md`、`docs/graph-atlas.md`、`docs/event-producer-consumer.md`、`docs/dependency-catalog.json`、`scripts/persistence-source-metadata.ts` 等随发布删除，脚本改为按需生成（`pnpm run gen-module-graph` 支持 `--out`）；`docs/cli-help.md` 保留仍受校验。文档治理同步收紧：一事实一主页、doc ownership 与预算校验、正文去掉源码行号（`6c4f76ddbb`、`1edfb8ea6c`）。
* **agent 测试注册迁入 `agent-loop-testkit`（`f64ef0b8bf`、`9cdde3d782`、`687f19ded1`）**：`register` 移到 testing 子路径并要求运行期 Agent 夹具；同时兼容旧 agents 配置 profile（`fa95a067ea`）。
* **Product Approval 门禁改为 diff 感知（`d1877a5cdc`、`85a2cfc512`、`efd40b6769`、`21d74c64f5`）**：只在真正改动 JS/TS 与包内 CSS 时要求审批，纯注释编辑不触发；生成的 Cordis catalogs、experimental IM 与 exec-host 包列入豁免（`2bf2e71e63`、`a22cedbb8c`、`08fe89801b`）。
* **UI 定位收敛（`ad5240ac19`、`a847ace5f5`、`998dc22957`、`96b4b8941f`、`e6a5eb4771`、`93d10e07da`）**：模型菜单与上下文面板改 `position-area`，模型菜单在 WebKit 上保持跟随 sticky 触发体并有五档 `position-try` 回落，composer 面板同样落到五档回落；会话面板展开活动折叠时保持其余分区折叠。
* **Web 与连接器（`8af1ae3c02`、`611c5f98ce`、`6ec0e8adb3`、`f83d338570`）**：空白主页对已登录账号问候（`#10275`）；MCP 导入跳过页签已持有的 server，重名时点名冲突，文档说明被留下的 server 与 tag 命名口径；`mcp-connector` 支持分页工具目录（`9da1b3b792`）。
* **react 19.3.1 收敛（`65a60b8e9e`、`2222fffc7b`、`9fd5740349`、`aade60a1e5`、`2cb89bdc28`）**：应用拥有运行时，浏览器构建去重 react/react-dom。
* **其余修复**：`adapter-lark` 保留行内强调两侧的 CommonMark flanking（`8dd370a55f`，`#9823`）；`lsp-stdio` 测试修 Windows managed-range 收尾与工作区清理（`87211941b1`）；`apps/web` 测试 tsconfig 按 `*.client.*` 分区并加校验（`467c8c50ea`、`d1fdada61f`）；快照语料按内容去重并复用唯一性断言（`cd750340a0`、`c635431f15`、`50d13a14ff`、`31b4838bde`）；账号导入测试在会话移除晚到时保持稳定（`10c0b6e6f0`，`#10401`）；门禁报告过期基线条目（`e70c966211`、`8aff8bac11`）。

### 上游 fork 侧（birdcoder2）能力

* **OEM 域名族物化（`3af9de9dd3`）**：`birdcoder` 绑定引入 `domainSuffix`/`domainPattern` 与 family 域名类，topology env 增加 `SDKWORK_OEM_DOMAIN_CLASS` 与公共主机层；webserver 覆盖键改用 canonical `birdcoder.com`（`c26ba0efe8`）。
* **专家名册扩充（`43ce08b7dd`、`ecc6c70448`、`b79c0102ac`、`ac52c695e6`、`646189bbfe`）**：新增教育与职业方向专家、行业教育 agent 镜像、本地召唤目录的教育分部加载与 host 面名册登记。
* **OEM 发布门禁（`a41d0fd4d1`）**：按 release-enabled 绑定逐个执行 OEM release gate。

### 本仓库（sdkwork-aidaxuesheng）本次更新

* **上游提交与消息原样保留**：本轮以 `git merge --no-ff` 落地（merge 提交双亲 = fork 上一轮提交 + `c8511c5561`），130 个上游提交及其 message、源码注释逐条进入历史，`HEAD..upstream/main` 合并后为空。
* **rc.2 后增量同步（2026-12-15，上游 `885a8a29f3` → `6238038cb5`，3 个提交）**：`4d47a18c8b`（release CI 为 OEM gate 物化 `sdkwork-specs` 工具兄弟仓）、`114b50ba6b`（execa 命令助手从 `scripts/release/process.ts` 拆出为 `scripts/release/command.ts`）、`6238038cb5`（恢复无程序的 client 聚合根并让 Windows tar fixture 可移植），共 16 个文件 / +213 −127，全部为 deepseek-harness 0.3.0-rc.2 发布工作线的后续修复；上游本次未改 CHANGELOG，本节为 fork 视角的当前版本总结，不叠加历史版本。唯一冲突 `apps/desktop/scripts/native-package-builds.mjs` 取双方并集：VS 探测沿用上游抽取的 `locateVisualStudioInstallation` 助手与含 `DSH_DESKTOP_VS_INSTALLATION_PATH` 提示的错误文案，fork 的 `configuredMsvcToolchain` CI 回退（Build Tools 无 vswhere 时的环境直采）整段保留，合并后 ESM 语法校验通过；无文件删除，67 个 `ui-sdkwork-*` 与全部 sdkwork 组件不受影响。
* **rc.2 增量同步（上游 `885a8a29f3`「chore(deps): repin the sdkwork siblings and plugins for the rc.2 release」）**：`scripts/sdkwork-sources.manifest.json` 与 `agent.workflow.json` 的 38 个兄弟仓 pin 前移到各仓已推送的 `origin/main`（2026-12-14），CI 按 pin 克隆到的清单与 `pnpm-lock.yaml` specifier 重新一致，`--frozen-lockfile` 安装恢复可过；两处双方都改过的 pin（`sdkwork-iam` → `aac96c7b`、`sdkwork-agents` → `d5ffbf00`）经本地兄弟仓 `merge-base --is-ancestor` 核验——fork 原pin 均为上游新 pin 的严格祖先，取上游侧；`plugins/*` 子模块随上游前移：`dsh-better-sidebar → 4306b053`（v0.35.1）、`sdkwork-OpenMausBot → 5ff7e16a`、`dsh-ui-usage-billing → b4aab13`（fork 自有仓 react 19.3.1 统一提交），`ds-harness-remote` 双方一致保持 `7858621a`。上游 CHANGELOG 的当前版本内容已并入本节，不叠加历史版本。
* **品牌与图标保持本仓库版本**：hero 品牌位（`EmptyHero`）仍是 `BirdLogo` 鸟标（fork-owned fallback 与上游新的 `conversation.hero.brand.mark` 槽位并存），欢迎标语保持「Help university students grow and realize their dreams」，欢迎窗口不显示 preview badge；`ui-sdkwork-feedback` 的 appstore 域名保持 `api.aidaxuesheng.com`；favicon 与桌面图标沿用本仓库版本。topology env 按本仓库默认绑定 `birdcoder`（AI学伴 / aidaxuesheng.com）由 `materialize-topology-env.mjs` 重新物化，同时吸收上游新增的 `SDKWORK_OEM_DOMAIN_CLASS=family` 结构层。
* **OEM 凭据按域名隔离（本仓库自有提交 `2152466f9a`，随本轮一并交付）**：`sdkwork-env-bootstrap` 的凭据束路径接受 `oemDomain` 并做目录段校验，落盘到 `~/.sdkwork/oem/<domain>/<application-code>/credentials/<profile>.json`；`bootstrap-app.mjs` 的缺凭据错误改为给出含 OEM 域段的标准路径；OEM 目录新增 `birdcoder-com`（BirdCoder / 鸟码 / birdcoder.com）第二绑定，`birdcoder` 绑定补 `domainSuffix`/`domainPattern` 并刷新全部 surface 的 deploy application id；`etc/oem/birdcoder/config/aidaxuesheng.com/` 落地域名命名 surface 配置集；各 env/topology 的公共应用 token 同步刷新；OEM 部署标准块（`SDKWORK-OEM-DEPLOYMENT-STANDARD: v1`）写入全部 AGENTS.md。
* **OEM 构建上下文按域名强制（本仓库自有提交 `cfab87f01c`，随本轮一并交付）**：构建、打包、镜像与部署入口必须先物化所选域名的构建上下文（`oem-build-context.mjs`）并以域名命名的 OEM env 集为构建输入，禁止拿默认品牌 env 编译后改写 baseURL/token；缺域名或产物与域名不符在产出与 SSH 变更之前 fail closed；`bin/apps-build.sh`、`bin/apps-package.sh`、`bin/apps-pkg-installer.sh`、`bin/docker-image.sh build`、部署脚本与 GitHub 打包入口全部接 `--oem-domain`；新增 `etc/oem/birdcoder-com/config/birdcoder.com/` 域名配置集并刷新 `aidaxuesheng.com` 载体。
* **SDKWork 组件面完整保留**：`packages/client/ui-sdkwork-*`（67 个）与 `packages/host/sdkwork-*`、`packages/bundle/sdkwork-*` 目录与组合行全部保留；上游 CUA 迁移只动 `packages/experimental/*` 与 `packages/computer-use/*`，未触及任何 fork 组件目录。
* **冲突解决（fork-first）**：`AGENTS.md` 的 Commands 段取上游「一事实一主页」收缩版（清单以 `package.json` 为权威）、PR 历史策略保留 fork 口径并把理由链接改指归档路径、OEM 部署标准块整块保留；`EmptyHero.tsx` 以 fork 的 `headlineText` 单元素承载上游的 headline 槽位（`renderSlot('conversation.hero.headline')`）与 `standalone` 逻辑，去掉 preview badge；`startup-auto-selection.e2e.ts` 保留 fork 标语文本并采用上游新的 fish 命中区选择器；desktop README 的欢迎窗口/快捷键段保留 fork 文案（笔记链接改指归档），更新资格段与打包段采用与本仓库脚本（`packaging/windows.env`）一致的口径；`pnpm-lock.yaml` 取上游版后按合并后清单重算。
* **退役路径随上游删除（非误删）**：`docs/module-graph.md`/`docs/module-graph.zh.md`（生成清单退役，`gen-module-graph` 按需生成）、2 份已归档迁移的 `implemented/` 笔记记录（归档副本内容完整保留于 `.agents/notes/archived/process/`，仅多一行 `Archived:` 标记）。
* **版本族一次对齐**：上游无对应文件的 fork-only 成员随上游对齐到 `0.3.0-rc.2`，避免 `DshFamily.verifyVersions` 在打包前否决发布；根 `pnpm-lock.yaml` 由合并后清单重录。
* **按快速交付要求**：本轮以「代码同步正确、fork 能力不丢」为交付目标，未把全量编译与测试作为合并前置，合并后的类型/运行时问题留待后续单独收口。
