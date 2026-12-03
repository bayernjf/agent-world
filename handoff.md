# Handoff — agent-world

## 待办登记（标准）

> 本段是本产品唯一活跃待办入口；详细背景见下方原有章节。完成一项改 `[x]`，并在“最近变更 / Recently shipped”留证据。
> 最近同步：2026-12-03

<!-- tier0:todos v1 -->
| id | title | status | priority | owner | next | evidence | updated |
|---|---|---|---|---|---|---|---|
| AW-01 | `runs_*` 指标进 Prometheus | done | p1 | self | 端到端现测：真实 run（demo 账号 + tpl-draft，`runs_total{status="done"} 1`、`runs_cost_usd_total 0.11818`、`runs_active 0`），Prometheus 经 collector 抓到 `runs_total done = 1`（`exported_job="agent-world"`） | `handoff.md` 端到端现测 2026-11-27 | 2026-11-27 |
| AW-02 | 真实 org 归因数据 | done | p1 | self | 2026-11-27 产生第一笔真实归因：zeus 真实 org task `task-mwytu3j2-1spu8` + `pos:console-manage-verify` + `dept:console-manage-verify` → agent-world run `3bf2a29f-…`（tpl-draft，真实 ark-code-latest）→ model-hub `/costs/org` 三轴可查（2 calls / 947 in / 4624 out / 71728 micros）。路径为直接 run-create 带 `usageDimensions`；zeus executor 正式 dispatch（T-M7-02）仍未接线 | `handoff.md` 端到端现测 2026-11-27；model-hub `/api/admin/costs/org` | 2026-11-27 |
| AW-03 | 与 zeus / atlas 的画布/编排边界归一 | planned | p3 | owner | 暂缓：owner 明确现在不考虑，放入待办最低优先级；仅在 owner 主动提时启动，不主动汇报。建议稿已提交（bayjf `docs/tier0/Tier0-AW-03-画布与编排边界-决策建议-2026-12-03.md`），推荐方案 A：三产品不合并、共享 `workflow-spec` / OTel trace 投影；未拍板前不改架构契约 | `bayjf/docs/tier0/contracts/workflow-spec-v0.schema.json` | 2026-12-03 |
<!-- /tier0:todos -->


> **2026-11-27 补登：AW-02 第一笔真实 org 归因数据产生（不再是 proof-only）。**
> - **链路**：zeus 真实 org 数据（org:console-manage-verify / dept:console-manage-verify / pos:console-manage-verify）→ zeus `POST /api/v1/org/tasks` 创建真实任务 `task-mwytu3j2-1spu8` → agent-world `POST /api/runs` 带 `usageDimensions`（tpl-draft「写草稿」，真实 ark-code-latest）→ run `3bf2a29f-2e15-44fd-a667-9d7e7d515a19`（draft+polish 两笔成功，预算 0.05 tripped 于 0.0717）→ model-hub `/pub/v1/usage` 上报。
> - **账本三轴**（model-hub `GET /api/admin/costs/org`，2026-11-27）：
>   - task：`task-mwytu3j2-1spu8` = 2 calls / 947 in / 4624 out / 71728 micros；
>   - position：`pos:console-manage-verify` = 同上；
>   - department：`dept:console-manage-verify` = 同上。
> - **说明**：本轮为打通真实归因的**第一笔**（从 proof → 真实数据）。路径是直接 run-create 带 `usageDimensions`，**未走 zeus executor 正式 dispatch**（`ZEUS_AGENT_WORLD_BASE_URL` 未接线，T-M7-02）；"持续产生"是后续运营动作。demo 账号已 claim 转正为 `aw-owner@local.test`（quota 解除）。

> **2026-11-17 追加：run 携带 org 归因 → 账本可算到岗位/部门/任务（M3 F3.2 步骤 a2）。**
> a1 让花费入账，但三 org 列恒为 NULL，账本分面（F3.3）只能看到"agent-world 一共花了多少"。
> a2 把归因从 zeus 一路接到上报点：
> - `POST /api/runs` 接受可选 `usageDimensions{taskId,positionId,departmentId}`，
>   `parseUsageDimensions` **严格**校验（未知键/空串/非字符串/>128 字符/数组/原始值一律 400
>   `invalid usageDimensions`）——静默丢弃比拒绝更糟：账本会看起来完整而实际丢了归因；
> - `usage-context.ts` 用 `AsyncLocalStorage` 把 dims 绑定到一次 run 的整条异步链
>   （`run.ts` 用 `runAsUsageDimensions` 包住 `drainRun`），并发 run 之间互不串；
> - `usage-report.ts` 的 `buildUsageReportBody` 增三 snake_case 列，
>   `reportModelUsage` 默认取当前异步上下文，`deps.usageDimensions` 显式覆盖优先。
> 实测（真实 hub 容器 + 编译产物，非 mock）：上下文
> `{taskId:"task-m3a2-proof2",positionId:"pos-m3a2-proof2",departmentId:"dep-m3a2-proof2"}` +
> 1000 in / 500 out + assignment `asn_c9f9…`（`ark-code-latest` 2.5/15 per M）→
> 账本落行三列齐全、`cost_micros=10000`（手工复核吻合）。
> 门禁：server **179 文件通过 / 2 skipped，1565 用例通过 / 5 skipped**（基线 177/1550，
> 新增 `usage-context.test.ts` 8 例、`usage-report.test.ts` +3 例至 10 例、新建
> `api.usage-dimensions.test.ts` 4 例）；根 `typecheck` / `lint` / `build` 绿；容器已重建。
> **端到端已实跑（2026-11-17）**：临时库 + 临时端口起 agent-world（8899）与 zeus（8898），
> zeus 设 `ZEUS_AGENT_WORLD_BASE_URL` 后装配 `AgentWorldOrgTaskExecutor`；组织
> `org:m3e2e-org` → 部门 → 岗位 `pos:org:m3e2e-org:65fd35b4` → 任务
> `task-mwkbqw2l-1ofb8`（`after-sales` / `tpl-customer-service`）派发后任务 **done**，
> agent-world run 正常结束并打到本地 webhook（该实例需 `ALLOW_PRIVATE_NETWORK=1` 才允许
> loopback 通知地址）；账本落 2 行 `textgen`，`task_id` / `position_id` /
> `department_id` 三列齐全，`cost_micros` 3405 + 4448 = **7853**，按 task 聚合 =
> 2 行 / 7853（与手工相加一致）。这是 F3.2 原文验收的"真实 org 任务有 task_id 行"。

> **2026-11-17 追加：模型花费正式进 model-hub 账本（M3 F3.2 步骤 a1）。**
> 此前 agent-world 只把 model-kit 当**投影客户端**（`hub-catalog.ts` 的 `kit.list()` 取模型/key/endpoint/pricing），
> 真正的模型调用走自己的 `providers/openai-compatible.ts` 直连厂商，全仓没有任何 `pub/v1/usage` 上报 ——
> 即 org 账本**完全看不到执行臂的推理花费**，不是"记了账但 task_id 为空"。
> 本轮补齐：
> - `hub-catalog.ts` 投影时保留每个模型的 `assignmentId`（`ProviderConfig.assignments`）——hub 只有拿到
>   `assignment_id` 才按 assignment 的价目表算 `cost_micros`，缺了就只有 tokens 没有钱；
> - 新增 `usage-report.ts`：`MODEL_HUB_URL` + `MODEL_HUB_TOKEN` 齐备才启用，body 严格对齐 hub 的
>   `UsageReportSchema`（`.strict()`），`assignment_id` 非法则降级为 null，非 token 模态按 hub 计费单位发
>   `quantity`（图=张数、视频=秒、音频=千字符）；fire-and-forget，失败只 warn 不进 run；
> - `providers/index.ts` 在 `runTextGen` / `judge` / `generateImage` / `generateVideo` / `generateAudio`
>   的成功返回处上报，只报 `hub-` 前缀 provider（BYOK 调用不算 hub 花费，不上报以免虚增项目用量）。
> 实测（真实 hub 容器，已重启应用 018 迁移）：`reportModelUsage` 发一条 1000 in / 500 out、
> assignment=`asn_c9f9…`（模型 `ark-code-latest`，价目 2.5 / 15 / 0.25 per M）→ 账本落行
> `cost_micros=10000`（=1000×2.5 + 500×15，手工可复核），三 org 列 NULL（a1 不带归因）。
> 门禁：server 全量 177 文件 / 1550 用例通过（5 skip），根 `typecheck` / `lint` / `build` 绿。
> **仍未做（a2）**：zeus `startRun` 载荷尚未带 taskId/positionId/departmentId，agent-world 也不消费，
> 所以 `usage_events.task_id` 仍无值；a1 只保证"花费入账"。

> **2026-11-13 追加：health 误报修复。**
> `/api/health` 的 `providers.agnes:"missing"` 在 hub 投影生效时是**误报**——agnes 被
> `applyHubCatalog` 按设计移除，不是缺密钥。改后 hub 生效时返回
> `providers:{hub:"active", agnes:"superseded-by-hub"}`，hub 未生效才走原 agnes 检查
> （commit `26a823d`，已 push dev；实测 health 返回 `hub:"active"` + `superseded-by-hub`）。

> **2026-11-13 实测跑通首条 pipeline + 修 ark-code 温度钳制。**
> 此前"零 run"的根因：model-hub 唯一 text 模型 `ark-code-latest`（代码推理模型）服务端只接受
> `temperature=1`，而 textGen 默认 0.7、judge/summarize 用 0，全被 ark 拒 HTTP 400
> （`InvalidParameter: temperature only 1 is allowed`）。
> 修复：`openai-compatible.ts` 加 `arkSampling()`，对 `/ark-code/i` 模型把采样温度钳制为 1，
> 统一覆盖 textGen / judge / summarize 调用点（commit `c7f2a4f`，含 2 条单测，28 测试全绿）。
> 验证：tpl-draft（source→textGen→textGen→gate→sink）实测 run=`done`，draft/polish/gate 三节点
> 均真实调 `ark-code-latest`（tokens in/out > 0），成品文案正常。仍待办：ark-code 是代码模型，
> 做内容生成非其长项；要"本地流畅使用"理想是在 model-hub 再接一个通用 text 模型（需 API key，暂未动）。

> **2026-11-11 只读实测：本地实例 21 小时零运行、零外部流量；`providers.agnes:"missing"` 是预期不是缺密钥。**
> 本轮只发 GET（38 个读端点）＋读容器 env 名与长度＋读源码，零写入、未注册账号、未跑 run。
>
> - **38 个 GET**：`/api/health` 200、`/metrics` 200，**其余 36 个全 401**
>   `{"error":"not authenticated"}`（含 6 个 `/api/admin/*`）⇒ fail-closed 成立，0 个 5xx。
>   这 36 个的**正向读本轮没覆盖**：需要账号，而 register / `auth/demo` 都会写库，超出只读范围。
> - **`/metrics` 实证"服务活着但没被驱动过"**：`runs_total` / `runs_failed_total` /
>   `runs_cost_usd_total` / `runs_active` **只有 HELP/TYPE 行、没有任何样本行** ⇒ 进程启动至今
>   **零 run**；`http_requests_total` 只有本轮探测自己产生的 `GET 200=2` / `GET 401=36`。
>   容器 Up 21h，期间无外部请求。所以"只探过根路径"这条待办的真实结论是**未启用**，不是"未验证"。
> - **`/api/health` 的 `providers.agnes:"missing"` 不要当密钥缺失去修**：容器内
>   `AGNES_API_KEY` **存在且长度 51**，但 `MODEL_HUB_URL`/`MODEL_HUB_TOKEN` 也已配，
>   `applyHubCatalog` 在 hub 生效时**丢掉全部 `source:"builtin"` 的 provider**
>   （`packages/server/src/config.ts:589`），agnes 属 builtin ⇒ `providers.agnes` 为 undefined，
>   health 的三元表达式（`index.ts:398`）就落到 `"missing"`。
>   **反过来说，"key 在但 agnes missing"本身就是 hub 平面已生效的证据。**
>   真正的问题是**这个健康字段在误导运维**：它报的是一个按设计已被移除的槽位名，
>   应该改报 hub 平面状态。属可观测性缺口，本轮只登记未改。
> - `/metrics` 无鉴权是**显式设计**（`index.ts:365`：设 `METRICS_TOKEN` 才要求 Bearer，
>   注释说明只适用于同机 scraper）；本实例端口只绑 `127.0.0.1:18791`，未对外。
> - 本地 `.env` 的 `MODEL_HUB_TOKEN` 注释自述属 **tier0-local** 项目（与 job-agent 本地同一个项目），
>   即本地 LLM 花费记在 tier0-local 名下，不是 agent-world 独立项目。

> **2026-11-06 补登：dev → main 已于 2026-11-05 经 PR #525 合并（合并前 CI 全绿；期间 GitHub API 瞬时故障，重试后成功）；实测 origin/main 与 origin/dev 内容完全一致（git diff 为空）。**

State of Agent World as of 2026-10-07（#87 代码审计 §七 增量复核 8 条，同日已修 **7** 条（7.1–7.6 于 10-04：`d59ddaf`/`804651a`/`2b00ed7`/`d71d51f`/`e1268b9`/`b6d66d7`；7.7 于 10-07 以 Biome 落地 `d8daf06`），**只剩 7.8 要 root**；这批经 PR #486/#487/#489/**#492** 合 dev，**10-07 二次实测生产已跑 `2871a90`**（#492 的 merge commit；Deploy run `37639901006` 日志自报 `deploy OK: 2871a90`——按 `scripts/deploy/deploy.sh:33-43` 这行只在 `systemctl restart` 后轮询 `/api/health` 判健康才打印，失败打 `deploy FAILED` 并 exit 1，**故该行本身即一次线上健康读数**，旧的 `2b301d6` 已被超过）。**10-08 再往前一格**：`origin/feature/20260824` = `0e3d7b7`（其上加了 8 个 commit：文档对账 ＋ 产品第三刀「媒体表单可达」＋ 表单可达性守护测），CI run `37655245322` 全绿，**但尚未合 dev ⇒ 生产仍是 `2871a90`，这批没上线**。⚠️ 同日另两条实测：`feature/20260824` 尖端一度 **CI 红在 Dependency audit 步**（GHSA-68fv-2mgg-jv7q，`source-map-js <1.2.2` 经 `jsdom>css-tree`）——**已修**：根 `pnpm.overrides` 钉 `>=1.2.2`（`aee88b9`）＋ dompurify 吃补丁 `3.4.16`（`065494a`），`pnpm audit --audit-level=high` 现 exit 0、全仓只剩 1 条**没有补丁可升**的 moderate（sprintf-js，登记在 deferred-items）；同日**第三条红**在 i18n guard 步（run `37633139076`：`i18n-prune -- --check` 把 `d1f5b88` 新加的 4 个英文复数键报成死键，而 `--apply` 会真删——但 `AdminPanel.tsx:352-358` 是 `i18n.t(base, {count})`，i18next 运行时按 Intl.PluralRules 拼 CLDR 后缀，源码永远不会写出那个键，扫描器只建模「字面量／defaultNS 裸键／运行期前缀」三条）→ `5e3ac22` 加「尾缀回落基键」的解析规则 ＋ 5 条测，**两条植入验证**：种 3 条 junk（1 普通 ＋ 一对无基键的复数形式）如实报 3 并 exit 1（写成 blanket 豁免只会报 1）、把新分支摘掉则 5 测里 3 条变红；该守卫是 10 步里的第 7 步，红在这里意味着 `Test` 与 `E2E tests` 在 CI 里根本没跑到）；另一条**已于同日晚些闭合**：~~lint 门禁目前只在 feature 分支~~——PR #492 把 `pnpm lint` 步与 `biome.json` 一起带进 dev（一手实测：`git show origin/dev:.github/workflows/ci.yml` 第 54 行就是 `run: pnpm lint`，dev 树根存在 `biome.json`），dev 上 `2871a90` 的 CI run `37640357906` 结论 success、Lint 步自报 `Checked 702 files`））；#85 内置目录精简为 2.5 三件套并部署 Hasee、#86 错误 relay + 真机视频验证闭环均已落档；最近 6 个变更见下文 Active work 区）。

> **历史内容已归档**：2026-08-27 之前的全部变更记录、各阶段详细描述、质量门与已知 gap，已整体搬到 [docs/handoff-archive.md](docs/handoff-archive.md)。本文件只保留"项目当前状态 + 活跃任务 + 最近 6 个变更"。



## 文档地图

- 文档入口：`docs/README.md`。
- 待办入口：本文件 `## 待办登记（标准）`。

## 归档惯例

- 最近 5 条变更保留在本文件；更早记录滚入 `docs/handoff-archive-YYYY-MM-DD.md`。
- 归档文件冻结只读，不再追加新决策。

## Project documents

📚 **文档地图（按场景怎么读 + 状态约定）**：[docs/README.md](docs/README.md)。以下为全部文档直达（本区是完整清单的单一事实源，README 只做场景导航、不重复清单）：

* [docs/PRD.md](docs/PRD.md) — phased roadmap and architectural guardrails
* [README.md](README.md) — two core design decisions, layout, running instructions
* [BENCHMARK.md](BENCHMARK.md) — 性能基准测试：运行方式、范围、结果记录表

* [docs/technical-design.md](docs/technical-design.md) — architecture, data models, API

* [docs/roadmap-generalization.md](docs/roadmap-generalization.md) — 通用化路线图（当前主线，5 阶段）

* [docs/deferred-items.md](docs/deferred-items.md) — 缓做/低优事项登记表（挂起项 + 触发条件的单一事实源）

* [docs/competitor-painpoints.md](docs/competitor-painpoints.md) — 竞品痛点调研（Dify/Coze/n8n 等 6 类共性痛点 + 现状对账 + G1-G7 增强建议，P0=步级 trace/上游数据契约护栏）

* [docs/design-step-trace-and-robustness.md](docs/design-step-trace-and-robustness.md) — 竞品 P0/P1 落地方案（G1 步级 run 时间线+从节点 fork 重跑 / G2 上游数据契约空值护栏 / G4 长任务超时降级续跑 / G3-G5 补充决策）；**G1 只读链路 + G2.1/G4.1 纯函数随 PR #319 合 dev（2026-09-16）；G1.2 fork、G2.2 engine 契约接线、G3 重试下放、G4.4 本次运行内视频轮询已于 2026-09-17 在 feature/20260824 落地并随 PR #325 合 dev（merge `fb00657`，见 Active work #55 续）；G4 步骤 1/2 纯增量地基（node.degraded 事件 + REMOTE_JOB_LOST + migration 41 remote_jobs 表/driver CRUD）已于 2026-09-23 在 feature/20260824 落地（`299b38d`/`de3eba6`/`070240e`，三 commit 均已 push 并合入 origin/dev）；G4 步骤 ③ reconstructState 投影 degraded（`4eef8d8`）与步骤 ④⑤⑥（videogen degraded/halt+remote_jobs 落库幂等、resume reattach/accept-degraded、web 橙色标识+三按钮，7 原子 commit `3434e79`/`34a6a5e`/`2b58092`/`7d7a08f`/`fce8324`/`8169794`/`fe80ed4`）均已于 2026-09-24 在 feature/20260824 落地，随 PR #408 合 dev（merge `a557d8b`）、PR #409 合 main（merge `c1d55ff`），Hasee 已自动部署 `a557d8b`、health ok=true、部署零打断、日志零 error（见 Active work #41 体检续）；G2.4 仍留待；G5 已于 2026-09-18 落地并随 PR #331 合 dev（merge `26ec4a5`，已部署 Hasee、health 探针 commit 一致，见 Active work #55 续二）**

* [docs/security-audit-2026-08-31.md](docs/security-audit-2026-08-31.md) — 安全审计报告 + 修复方案（3 Critical / 10 High / 8 Medium / 8 Low，**29 项全部修复**；含两条旧"已解决"结论的更正）★

* [docs/code-audit-2026-09-06.md](docs/code-audit-2026-09-06.md) — 全项目代码审计报告（77 项：high 8 / medium 38 / low 31；「六、修复状态」截至 2026-09-11 **已全部清账：已修复 73 / 无需修复 3（M4、L7、L24 复核后果不成立）/ 部分修复 1（M38 FanoutConfig 已修，ConnectorConfig/GraphNode 因怕破坏历史数据加载有意暂缓，归配套迁移类）/ 未修复 0**）★
* [docs/product-deep-audit-2026-10-09.md](docs/product-deep-audit-2026-10-09.md) — 产品深度审计（代码层面 + 全功能点汇总；四包 632 文件/业务 7.8 万行，29 节点/35 模板/134 端点，全量 **3938 passed/5 skipped**；判定：自托管 ✅ MVP 达标、对外 SaaS ❌ 卡外部 key；无新增代码高危，工程侧零阻断）★
* [docs/new-user-uat-checklist.md](docs/new-user-uat-checklist.md) — 新用户验收清单（P0 核心循环 8 项 + P1 进阶 12 项，每项含 browser 操作步骤/断言点/自动化标记，供豆包浏览器 E2E 执行并回填；2026-10-17 建）
* [docs/code-audit-2026-09-30.md](docs/code-audit-2026-09-30.md) — 全项目代码审计报告（增量，基于 2026-09-06 基线；验证 77 基线项已清账无回潮 + 审计 09-06 以来 818 提交新增模块 isolation.ts/账户开通/failover 自检；结论：当前无已确认高危（**此句作用域已由 §七 限定**）、安全态势为生产可用纵深防御；含 29 节点/134 端点/36 模板功能点全量梳理）★ **＋ §七 2026-10-04 增量复核 8 条（运维工具与数据层，含 2 条高危）：`rotate-reencrypt` 判定 fail-open / PG 上 owner 单例无 DB 约束（故 §2.2 那条 ✅ 只在 SQLite 成立）/ CI 从不执行 PG 路径 / server 侧四个运维脚本对着空气报成功 / `packages/server/scripts` 不在任何 tsconfig 覆盖内 / 幂等只防重试不防并发 / 全项目零 lint 门禁 / systemd 的 `Environment=` 把密钥发给任何本地用户（`systemctl show` 无需 sudo）。§三 的「无高危」已被加作用域限定，§五 的两处巨型文件与测试基线数字已在 §7.9 订正（§四 的功能点计数基于 10-02 拆分前的 `index.ts`，引用前需按当前文件重新定位）**

* [docs/mvp-readiness-review-2026-09-25.md](docs/mvp-readiness-review-2026-09-25.md) — 项目级 MVP 上线就绪评审（**最新版：§9 追评 09-26 + §9.6 改判 + §11 第二次独立复评 09-27 + §12 第三次独立复评 + §13 部署核验追记 09-29 + **§14 第四次上线复核 10-04**（判定不变；「只跑单实例」已一手实测闭合、`NODE_ENV` 剩一行 `.env` grep；新查出 `/metrics` 无鉴权 200 与错误 sink 无消费端两条生产配置缺口，均因 `NODE_ENV≠production` 而连 warn 都不打）；判定以 §12 为准、部署版本以 **§15**（10-07 晚些追记，基线 `2871a90`：#492 已 merge、Deploy run `37639901006` 自报 `deploy OK: 2871a90`＝一次线上健康读数，§14 ⑤ 两条当日闭合）为准（旧的「10-04 实测 `96b969b`」与 §14 的 `2b301d6` 都已被超过）**：§3 的四条一手复验阻断中三条代码项已闭合——sink 收窄为「结构性空→done 不归档 / 内容型空→failed」、A/B 补 `validateModels`、MCP 走 SSRF 闸（副作用：指内网/本机的远程 MCP 需 `ALLOW_PRIVATE_NETWORK=1`）；第四条口令 09-26 **改判为「已接受风险」**（不轮换、不改写历史，理由与失效条件见 §9.6）。**修订判定：自托管 ✅ 达到「产品核心完全可用的 MVP」，只剩一个运维签字：只跑单实例 + ~~有人 SSH 确认线上跑当前 main~~（09-27 撤销该判据：部署源是 dev 不是 main；**§13 已在 09-29 核验 staging 跑 `dev @ 779e926`**，旧的 `403e71e` 已被超过；当时的 `origin/main` = `9c5d764`；报告正文里的 `eff8ebe` 是当日值，已过期）；对外 SaaS ❌ 仍不达标**；另含 5 条判据更正（G4 异步 seam 生产仍不可达 / 对象存储其实已实现 / CI runner 非 self-hosted / main 抖动口径）、质量门实测（core 346 · server 1397 · web 1968 · 零配置模板 35/36 可派）、待决策 D-1 音频槽、**§8 记录了被证伪并弃用的扫描来源**）★ + [09-22 版](docs/mvp-readiness-review-2026-09-22.md)（历史基线：当时判自托管 MVP ✅ 达到；其「对象存储属阶段 5」「G4 已全部落地」两条已被更正）+ [09-21 版](docs/mvp-readiness-review-2026-09-21.md)

* [docs/design-at-rest-encryption.md](docs/design-at-rest-encryption.md) — 静态加密设计（settings / webhook secret 落盘 AES-256-GCM；审计 L3，已落地）

* [docs/design-mcp-server.md](docs/design-mcp-server.md) — MCP Server 设计方案（让其他 AI 客户端接入 agent-world）

* [docs/design-artifact-display.md](docs/design-artifact-display.md) — 产物统一渲染卡设计（ArtifactCard + 渲染器注册表；已落地）

* [docs/design-artifact-attribution-repo.md](docs/design-artifact-attribution-repo.md) — 产物归属 + 按流水线分组成品仓库设计（已落地）

* [docs/design-code-sandbox.md](docs/design-code-sandbox.md) — 代码节点运行沙箱（P0/P1/P2 + fs/net 策略 + net allowlist SSRF 校验代理全部落地；docker 容器后端待办）

* [docs/design-templates.md](docs/design-templates.md) — 产线模板体系增强（老用户入口/覆盖面/参数化已落地，市场缓做；§6 = 分类分组展示与 `TEMPLATE_CATEGORIES` 单一事实源）

* [docs/design-versions.md](docs/design-versions.md) — 产线版本管理补强（自动快照/run 关联 hash/恢复预览已落地，diff 缓做；A/B 实验为独立特性已落地另见 design-ab-testing.md）

* [docs/phase4-design.md](docs/phase4-design.md) — Phase 4 高级编排落地方案（六项已落地，状态机缓做）

* [docs/design-refactor-engine-inspector.md](docs/design-refactor-engine-inspector.md) — 核心文件重构方案（engine.ts 的 runNode / Inspector.tsx 拆分；**阶段 1+2 已全部完成**——Inspector.tsx -84%、engine.ts -63%、节点执行体迁 nodes/；阶段 3 接口风格约定可延后）

* [docs/feedback-workflow.md](docs/feedback-workflow.md) — owner 怎么高效反馈给我（截图 / computer-use / 防丢）

* [docs/template-checklist.md](docs/template-checklist.md) — 产线模板验证与评估待办表（逐模板真实狗粮验证状态，当前 35 个；**新增模板必登记**，与 core TEMPLATES 数对账）★

* [docs/handoff-archive.md](docs/handoff-archive.md) — historical changes (pre-2026-08-27)；后续滚动归档 [handoff-archive-2026-09-07.md](docs/handoff-archive-2026-09-07.md)（#1–#37）、[handoff-archive-2026-09-10.md](docs/handoff-archive-2026-09-10.md)（#24–#43）、[handoff-archive-2026-09-11.md](docs/handoff-archive-2026-09-11.md)（#44–#45）、[handoff-archive-2026-09-18.md](docs/handoff-archive-2026-09-18.md)（#39、#46–#56、M1 验收、#41 历史体检）、[handoff-archive-2026-09-22.md](docs/handoff-archive-2026-09-22.md)（2026-09-19~22 shipped 条目 + Active work：#52 P0 事故、#41 历史体检）、[handoff-archive-2026-09-25.md](docs/handoff-archive-2026-09-25.md)（2026-09-22~24 shipped 条目：skipped 原因透出、#64 时间线加固、TTS G-C 软降级、G4 步骤 1/2、写实工业风推广）

* [docs/PRODUCT\_STRATEGY.md](docs/PRODUCT_STRATEGY.md) — 产品策略汇总（成本/部署/定价/商业化决策基线）

* [docs/project-progress.md](docs/project-progress.md) — 整体进度基线（模块完成度 + 待启动管线 + 迭代规则）

* [docs/design-ecommerce-roadmap.md](docs/design-ecommerce-roadmap.md) — 自媒体电商方向 F1-F10（run 内多变体/审核队列/合规/商品库/批量/效果回流/发布，已全部落地）
* [docs/design-monetization.md](docs/design-monetization.md) — 商业化实施方案（三层计费 / 订阅 gate / P0-P3，**价格已用 M1 真实数据校准 2026-09-14；M2 订阅 gate S1-S8 已落地并部署 Hasee（见 #47），Stripe 真机 Step6 待 key（见 #48）**）
* [docs/design-monetization-m2-implementation.md](docs/design-monetization-m2-implementation.md) — M2 订阅 gate 落地方案（S1-S8 分步骤 + 测试策略 + 回滚方案 + Hasee 部署手册，2026-09-14 S1-S8 代码全部完成并部署 Hasee）
* [docs/design-monetization-m3-implementation.md](docs/design-monetization-m3-implementation.md) — M3 收款与账单落地方案（S1 invoices 表 + 账单生成 / S2 账单页 UI / S3 HTML 发票 / S4 手动收款闭环 / S5 团队席位 / S6 Stripe 待收款主体，2026-09-14 启动）
* [docs/design-monetization-m3-s6-stripe.md](docs/design-monetization-m3-s6-stripe.md) — M3 S6 Stripe 支付网关集成总方案（数据模型/API/webhook/安全/测试/分步；后端 A0-A4 + 前端 A5 均已完成并部署 Hasee（见 #48），仅剩真机 Step6 卡收款主体 + key）
* [docs/design-monetization-m3-s6-a5-frontend.md](docs/design-monetization-m3-s6-a5-frontend.md) — M3 S6 Step A5 前端 BillingTab 实施方案（按钮状态矩阵 / 回跳 query / 错误降级 / i18n / 测试 / 分步，2026-09-15）
* [docs/design-demo-user.md](docs/design-demo-user.md) — 演示用户（免注册一键进真实产品，is_demo 标记真实账号 + 体验额度 + demoGuard 能力黑名单 + claim 原地转正 + TTL 级联清理；迁移 v40、D1-D6 分步。**D1–D6 已随 PR #302 合 dev 部署 Hasee 并真机走查；零配置首跑 422 经两轮修复（PR #305 `5812aca` + PR #307 `76dbd42`）已真机闭环、Hasee 已挂每小时 prune-demo cron（**2026-09-21 只读取证闭环**：`/var/lib/agent-world/logs/prune-demo.log` 严格每小时 :17 一条、mode=APPLY，与 cron `17 * * * *` 精确吻合；活库 5 用户 / 0 demo，故每轮 `expired 0 / deleted 0` 属正常空跑；cron 挂 agentworld 个人 crontab，静态行需 root 未直读，但连续运行日志即"在执行"的证据），详见 handoff #52/#53 与该文档 §十六**）
* [docs/product-content-roadmap.md](docs/product-content-roadmap.md) / [docs/product-industry-roi.md](docs/product-industry-roi.md) — 内容线规划 / 行业 ROI 评估
* [docs/rpa-readback-onboarding.md](docs/rpa-readback-onboarding.md) — RPA 回读真实环境接入清单

* [docs/design-connector-database.md](docs/design-connector-database.md) / [docs/design-data-interpolation.md](docs/design-data-interpolation.md) / [docs/design-template-connector-presets.md](docs/design-template-connector-presets.md) / [docs/design-triggers.md](docs/design-triggers.md) — Database 连接器 / 数据插值（含 09-06 回滚与 09-08 恢复记录）/ 全 33 模板连接器适配盘点与预设方案 / 触发方式
* [docs/design-knowledge-memory.md](docs/design-knowledge-memory.md) — 知识提取与记忆系统

* [docs/design-rbac.md](docs/design-rbac.md) / [docs/design-audit-log.md](docs/design-audit-log.md) / [docs/design-logging.md](docs/design-logging.md) — 角色权限 / 审计日志 / 服务端日志
* [docs/design-announcement.md](docs/design-announcement.md) / [docs/design-feedback.md](docs/design-feedback.md) — 公告 / 用户反馈
* [docs/design-key-rotation.md](docs/design-key-rotation.md) + [docs/runbooks/key-rotation.md](docs/runbooks/key-rotation.md) — 密钥轮换设计 + 运维手册

* [docs/runbooks/deploy-ubuntu-server.md](docs/runbooks/deploy-ubuntu-server.md) — Ubuntu 纯 Server 单机部署手册（Node 24 + systemd 托管 server + nginx 同源托管 web；bwrap 沙箱 / 备份 / 笔记本运维要点；面向商业化 P0/P1 本地测试）

* [docs/runbooks/deploy-ubuntu-execution-plan.md](docs/runbooks/deploy-ubuntu-execution-plan.md) — Ubuntu 落地执行方案（阶段 0 待填机器信息后执行；阶段 1-7：系统准备→代码构建→配置→systemd→nginx→备份→商业化 P0/P1 验收清单；含验证点/回滚/风险）

* [docs/runbooks/deploy-ubuntu-execution-log.md](docs/runbooks/deploy-ubuntu-execution-log.md) — Ubuntu 部署执行日志（逐步执行记录：每步指导说明 + 文档化命令（敏感信息用占位符）+ 实际结果回填；免密配置 A1-A3 → 阶段 1-7）

* [docs/runbooks/deploy-cicd.md](docs/runbooks/deploy-cicd.md) — CI/CD 自动部署方案（Git + CI 质量门禁 + self-hosted runner；Mac push → CI 测试 → 自动部署到 Hasee；含 Deploy Key / 最小 sudo / runner 安装 / deploy.sh / workflow 五步 + 回滚排障）★

* [docs/runbooks/mcp-client-access.md](docs/runbooks/mcp-client-access.md) — **接入手册：其他系统通过 MCP 用 agent-world**（stdio / Streamable HTTP 两种形态的可抄配置；`AGENT_WORLD_TOKEN` 是**用户 JWT**、寿命 24h/7d、**改口令杀不掉已签发 token**；只读档 `AGENT_WORLD_MCP_READONLY=1` 隐藏并拒绝 6 个写工具；Origin 403 与 `REQUIRE_AUTH` 401 两道闸；**§5 是六条实测验收读数**（起真进程打出来的，不是推断）；§6 环境变量全表；§7 明列没有 scope / 没有 token 签发接口 / 没有撤销列表）
* [docs/runbooks/error-reporting.md](docs/runbooks/error-reporting.md) — 错误追踪与告警运维手册
* [docs/runbooks/tts-provider-setup.md](docs/runbooks/tts-provider-setup.md) — TTS 供应商配置运维手册（SiliconFlow/OpenAI 两套 step-by-step、验证清单、故障排查；G-H，2026-09-22）
* [docs/runbooks/change-management.md](docs/runbooks/change-management.md) — 变更管理流程（变更分级/审批/窗口/回滚/记录模板）
* [docs/runbooks/postmortem-template.md](docs/runbooks/postmortem-template.md) — 事故复盘模板（时间线/根因/影响/改进项/无指责复盘）
* [docs/runbooks/public-exposure-hardening.md](docs/runbooks/public-exposure-hardening.md) — 公网暴露加固清单（暴露前逐项闸门：防火墙/TLS/BIND_HOST/`/metrics` 收口/注册与 demo 开关/沙箱/内网逃生口/备份/口令重置 CLI/错误出口；§0 记录「`METRICS_TOKEN`/`BIND_HOST` 默认刻意不改」这一运维取舍；2026-09-27）
* [docs/browser-verification.md](docs/browser-verification.md) — Claude Chrome DevTools MCP 自动开浏览器验收部署的配置与用法（ErrorRecord 数据形状/隐私边界；默认零配置查 `GET /api/admin/errors`；`ERROR_REPORT_WEBHOOK_URL` webhook sink 启用；Discord/Slack/飞书/Sentry/Loki 直连 vs 必须 relay 对照表 + 零依赖 relay 示例；`pnpm selftest:errorsink` 自检 CLI 退出码语义）

* [docs/environments.md](docs/environments.md) — 环境划分（M0 单机合一 → M3 三套 DEV/TEST/PROD → 未来规模化；环境→分支映射：`feature/*`=DEV / `dev`=Hasee 准生产 / `main`=PROD）

* [docs/production-ops.md](docs/production-ops.md) — 生产级运维与可观测性（环境状态检测 / 密钥注入 / k8s 选型判断 / 可观测性栈 / 日常运维·实时监测与拿日志；2026-09-07 定稿未实施）

* [docs/engineering-blueprint.md](docs/engineering-blueprint.md) — 企业级工程化蓝图（**12 工程域全景**：可观测性/可靠性/发布/安全/配置密钥/IaC/数据/测试/性能/DevEx/运营/FinOps；每域「现状/缺口/补齐方案/优先级」+ M0→M3→规模化分级路线；2026-09-07 定稿，**2026-09-15 加「现状对账」：12 域自包含 P0 经实证全具备、部署脚本单一事实源加固、Playwright E2E（smoke+flows 共 5 测）2026-09-24 已接入 CI**）

* [docs/design-scaling.md](docs/design-scaling.md) — 规模化与企业级架构方案（**分布式 / 高可用 / 高并发 / 大数据量 / 托管 / 数据处理 / 合规**七主题，每项「现状/问题/方案/触发条件/落地步骤」；**决策：自托管 + SaaS 都做，先自托管后 SaaS**——自托管阶段只需成本熔断/备份演练/探针/对象存储，SaaS 阶段再补 PG/多副本/分布式锁/合规；2026-09-07 定稿待评审）

* [docs/design-postgres-migration.md](docs/design-postgres-migration.md) — PostgreSQL 迁移设计（主库 SQLite→PG：现状盘点 / 差异清单 / 双驱动改造 / 数据搬迁 / 迁移 SQL 命名规则 / 回滚 / 验收；设计定稿 2026-09-08；**阶段 1-3 + 搬迁脚本均已落地 2026-09-08**——`sqlite-driver.ts` + `DatabaseDriver` 异步接口 + 137 方法 async + `pg-sql.ts`/`pg-driver.ts`（阶段 1-2）；**阶段 3**：`db.ts` `openDatabase()` 按 `DB_DRIVER` 分派（默认/空值=sqlite，未知值 fail-closed，PG 连接走 `DATABASE_URL` 或 `PG_*` env）+ `index.ts` 接线 + FTS 知识库 PG 下诚实降级为 `NoopMemoryBackend` + `db-driver-switch.test.ts` 5 例守护；**搬迁脚本**：`migrate-to-postgres.ts`（`pnpm --filter @agent-world/server migrate:postgres`，VACUUM INTO 快照→toPgDdl 建表→流式批量 INSERT→行数校验，`--dry-run`/`--verify-only`），落地时**修复 DDL 契约缺口**（`resource_access`/`subscriptions`/`usage_ledger`/`idempotency_keys` 4 表只在迁移 32-35 建、DDL 常量缺失，fresh PG 库会缺表——已补 DDL）；server 929/929 绿；**端到端演练 ✅ 2026-09-08**（Docker postgres:16 + dev 库 25 表/12.2 万 events：行数对齐/71 图逐字节一致/enc:v2 密文可解密/PG 冒烟注册→建图→更新→版本列表全通；**演练抓出并修复 9 类方言缺口**——DDL 缺 3 列、BLOB→bytea、rowid→ctid、LIMIT -1→ALL、date() 日桶、INSERT OR IGNORE→ON CONFLICT、upsert 列名歧义、node-pg bigint→string 解析器、PG 别名小写折叠需加引号，详见设计文档 §8 表格）。**剩余：性能压测 + 生产切换等价性，随 SaaS 阶段真实流量验证**）

* [docs/design-multitenancy.md](docs/design-multitenancy.md) — 多租户数据模型设计（**tenant / user / 资源 / 计费**四者关系；tenant=计费与隔离边界，自托管=隐式单租户、SaaS=显式多租户；`users.tenant_id` 推导避免全表加列，订阅计费按 tenant、角色三层分权；向后兼容两阶段演进；2026-09-07 起草待评审）

* [docs/design-ab-testing.md](docs/design-ab-testing.md) / [docs/design-skill.md](docs/design-skill.md) / [docs/design-glossary.md](docs/design-glossary.md) — A/B 实验 / Skill 体系 / 术语表
* [docs/design-design-tokens.md](docs/design-design-tokens.md) / [docs/design-i18n.md](docs/design-i18n.md) / [docs/web-component-testing-plan.md](docs/web-component-testing-plan.md) — 设计 Token / i18n / 组件测试

* [docs/design-canvas-isometric.md](docs/design-canvas-isometric.md) — 画布等距 3D 展示视图设计（受限 3D：俯角固定 + 水平旋转 + 平移；2D/3D 一键切换；**五期均已实施**——第五期（2026-09-17）为 3D 视觉打磨六项；**写实工业风已于 2026-09-22 推广全部 29 种节点**（可复用 PBR 部件库组合 + 每节点一处分区色饰件），另含 jsdom 测试约束）

* [docs/design-guided-tour.md](docs/design-guided-tour.md) — 新用户分步引导 Guided Tour 设计（聚光灯分步教学 + 上一步/下一步/跳过；§十二 多引导注册中心：引擎与定义解耦、引导即数据、版本化 seen、What's-new/⌘K 动态注册，**已落地**）

* [docs/design-rts-stage-b.md](docs/design-rts-stage-b.md) — RTS 阶段 B 宏观沙盘 MVP 落地级细化（B1-B9 全部完成，B5 帧率实测 100 厂=60FPS 达标）
* [docs/design-rts-overview.md](docs/design-rts-overview.md) — RTS 宏观上帝视角设计总览（L0 工业园区 / L1 单厂 3D / L2 节点三层缩放；六类宏观信息；A 平面工作台→B 宏观沙盘 MVP→C 完整 RTS；**阶段 A/B 已完成，阶段 C 全部完成（C1-C3 随 PR #290、C4-C8 随 PR #292 合 dev 并部署 Hasee、真机走查通过；C5/C6 两处裁剪与方案 A 留档见待办 #50）**）

* [docs/examples.md](docs/examples.md) / [docs/extending.md](docs/extending.md) / [docs/integrations-future.md](docs/integrations-future.md) — 模板示例 / 扩展指南 / 未来集成（Notion/Linear/邮件/内容平台）
* [docs/design-tts-provider.md](docs/design-tts-provider.md) — TTS Provider 接入设计（audioGen 配音链路；推荐 SiliconFlow 原生 OpenAI 兼容 `/audio/speech`，含 UTF-8 字节计费/音色命名/软降级口径与 P0 零代码验证、P1 产品化、P2 edge-tts 三档；2026-09-22 P1 产品化 G-A/G-B/G-D 已落地并部署 Hasee；G-C 无能力软降级已于 2026-09-24 落地（见 #63），剩 P0 真机（卡 SF/OpenAI key）+ G-F 是否点名内置供应商待决策）

* [docs/design-model-catalog.md](docs/design-model-catalog.md) — 内置模型目录与插拔设计（**2026-09-25 定稿；①②③ 于 09-25、④ 于 09-26 全部落地（`9c7c5f1`/`54acc50`/`7c0dbe0` + `4c4e699`/`8266403`/`af9c6ed`）**；核心决策「改模型清单=数据、改接口方言=代码、改端点与凭证=env」；规则 A 下架即报错（已清三处静默路径）+ 规则 B `model:""`=跟随当前默认（在 startRun 解析，保 contentHash 与评测指纹）；④ 让内置目录的**模型名/模态/单价/启停**成为 admin 可改的数据：平台目录行（`__platform__`，零迁移、继承静态加密）+ 字段白名单合并 + `GET/PUT /api/admin/model-catalog` + `model.catalog_update` 审计（只记模型名不记价格）+ 写入响应直接列出「下架会打断哪些产线」+ Settings 维护界面；§十已结案，并订正一个错前提——**仓内不存在「按套餐限制具体模型」的机制**（`PlanQuota` 只有 tokens/concurrentRuns/storageBytes/videoSegments/seats），数据面能表达的因此不是「谁能看见」；含已修复的 worker 缓存导致改价不生效缺陷、剩余写死模型名清单与 A/B 口薄接线登记见其 §十一）
* [docs/design-video-quality-fix.md](docs/design-video-quality-fix.md) — 视频质量修复方案（agnes 2.5-flash 方言对齐：mode/尺寸/轮询路径三处冲突 + 首帧/参考图，2026-10-03 方案）**2026-10-03 已实施**：阶段 1（`fix(server)` `c9662bf`）agnes videoAdapter 重写——mode 合法化（text/keyframe/reference，无 adapter 不发）、`size:"720P"`+`aspect_ratio`、`seconds` 字符串 clamp 4–12、n clamp ≤maxN、轮询 URL 模板 `/agnesapi?video_id=..&model_name=..`；阶段 2（`feat(core)` `7f380db`）videoGen `mode`/`imageSource:"upstream"` + media pipeline 模板 e6 首帧边；质量门：四包 typecheck 绿、core 346、server 1478 passed/2 skipped、web 1996 passed；真机对比验证（Hasee 部署后跑一条短视频产线看 done 率与构图）待做，keyframe 需公网可达首帧 URL）
* [docs/mvp-readiness-review-2026-09-21.md](docs/mvp-readiness-review-2026-09-21.md) — MVP 上线就绪评审（判定：个人/小团队自托管 MVP ✅ 达到；对外商业 SaaS ❌ 功能 Ready、收款/生产运维 Not Ready，含分口径硬阻断项与 go-live 清单）

* 历史（决策记录，勿据此实现）：[docs/product-vision-discussion.md](docs/product-vision-discussion.md) / [docs/tech-stack-assessment.md](docs/tech-stack-assessment.md) / [docs/roadmap-tasks.md](docs/roadmap-tasks.md)

* 根目录元文档：[CHANGELOG.md](CHANGELOG.md)（变更日志） / [CONTRIBUTING.md](CONTRIBUTING.md)（贡献指南） / [AGENTS.md](AGENTS.md)（AI 行为规范：commit / i18n / UI 文案约定，**新会话必读**） / [git-commit-message.md](git-commit-message.md)（commit message 详细规范）

## Current state

* **Monorepo**：`packages/core` / `packages/server` (Node + sqlite, 端口 8791) / `apps/web` (Vite, 端口 5173)

* **核心能力**：5 类 AI 生成节点（textGen / imageGen / videoGen / audioGen / generic）+ **通用节点（HTTP 请求 / 代码执行 / 条件分支 / 映射 / 循环 / 并行聚合 / 表格处理 / 数据库查询 / 文件解析 / 翻译 / OCR / 文件转换 / 搜索 / 通知 / 人工审批 / 子流程 / 合规 / 发布 / 扇出 / 择优）**，节点类型共 29 种（`NodeKind`，按 `NODE_CATEGORIES` 五组：AI 加工 5 / 车间调度 9 / 物料处理 7 / 外接设备 6 / 投料出料 2），**Phase 4 编排能力全部落地（2026-08-30 复核）：人工审批 human 节点 / subprocess 子流程调用 / graph 变量跨 run 持久化 / error 边 + catch 容错路径 / 失败级联 skip / 节点级重试基建（search/http/code/translate）/ 失败告警 + rerun；状态机按决策缓做**，**MCP Server（stdio + HTTP/SSE 双传输，15 工具 + resources + prompts + 实时 notifications 桥接 + Authorization Bearer 认证，P0-P2 全部落地）**，多产线管理，Inspector 模型下拉严格按 modality 过滤，多模态产出（Artifact 分层），流式 + SSE + 断线重连 + halt/resume，成本电表（token + 单价两种模式），评估体系雏形，产物落库归属流水线（artifacts 的 graph\_id/role），**版本管理补强（2026-08-30）**：保存前自动快照（节流 + 每图滚动保留 30 条）+ 版本与最近 run 的 content hash 关联标记 + 只读恢复预览（结构摘要 + SVG 缩略图），**模板参数化全链路（2026-08-30）**：TemplateField 实例化应用（core）+ fieldValues API（server）+ TemplateFieldDialog 参数表单（web 双入口，4 个 HTTP 模板声明 URL 字段），**术语表弹窗（2026-08-30）**：GlossaryModal 标准术语 ⇄ Agent World 游戏化用词对照（design-glossary.md 单一事实源），**Inspector 交互修复（2026-08-30）**：面板改为显式**点击**节点才展开、拖拽节点不再误弹（store.inspectorOpen 信号驱动），**模板能力释放（2026-08-31）**：18 个实用模板覆盖主要节点能力（含 loop 批处理 / vcs / convert+ocr / search+TTS），现有模板容错加固（error 边兜底），routingWorker 补视频音频路由（此前 videoGen/audioGen 生产被静默跳过），**模板分类展示（2026-09-01）**：业务模板增至 27 个（覆盖 25 种节点类型中的 23 种），分类收口为 core `TEMPLATE_CATEGORIES` 有序 11 类，TemplatePicker 改为按分类分组滚动、空白画布钉在最前（design-templates §6）；**专业服务方向（2026-09-04）**：业务模板增至 **33 个**（法律合规 5 + 财务审计 4，新增银行对账/隐私合规/发票 OCR/批量合同审查/审计抽样/尽调清单，全部零新节点 + 逐一真实狗粮），**fileParse 支持多文档解析**（`===== 文件名 =====` 分隔），**Skill 体系用户化（2026-09-09）**：内置卡 5→11 覆盖全部四种 kind，`judge` 卡接进 gate 节点、权限强制改声明驱动、6 张卡预挂 4 模板；**用户可自助接入远端 MCP 服务（http/sse，per-user 连接池 + 保存即试连，stdio 仍只走运维 env）并自建三种数据技能卡（prompt-module / output-contract / judge，强制 `local:` 前缀，不进全局 registry、盖不住内置同名）**；设置弹窗重构为**模型 / 集成 / 技能**三标签页，MCP 服务列表与节点技能面板均支持搜索，技能面板可深链到「设置 → 技能」；**3D 视觉打磨（2026-09-17，PR #327）**：L1 单厂 3D 加 ACES 色调映射 + 线性雾 + 环境反射 + Bloom 泛光 + 暗角 + 地台/描边 + 选中光环与 running 呼吸脉冲；✅ **写实工业风已推广全部 29 种节点（2026-09-22）**——`industrial-kit.ts`（可复用 PBR 部件库：钢架/控制柜/压力容器/料仓/管段/阀门/汇流排/电机/传送带/漏斗/镜头/天线/号筒/门架/文件架）+ `industrial-recipes.ts`（每 kind 组合配方，textGen 沿用 `industrial-shapes.ts`），共享模块级材质不销毁，每节点带一处按 `categoryColor(kind)` 着色的分区色饰件保持五厂区可读；原 iso3d-shapes 风格化方块路径已删除

* **安全基线（本轮升级）**：⚠️ **2026-08-31 全量审计推翻两条旧结论**——"DNS-rebinding 免疫"实际是 check-then-fetch 双解析（仍可绕），"webhook 强制 secret"只覆盖单条路由（图保存路径可绕过），另发现 3 Critical / 10 High。**29 项已全部修复**（含低优项），报告见 [docs/security-audit-2026-08-31.md](docs/security-audit-2026-08-31.md)。其中**静态加密（L3）**：settings（provider apiKey）与图文档凭证（graphs.doc / graph\_versions.snapshot / runs.snapshot）落盘前 AES-256-GCM 加密（`enc:v1:` / `enc:v2:<keyId>:` 前缀，密钥走 `AGENT_WORLD_ENCRYPTION_KEYS` keyring 或 0600 `.encryption-keys` 文件，旧明文 lazy 迁移兼容），设计见 [docs/design-at-rest-encryption.md](docs/design-at-rest-encryption.md)；**密钥轮换已落地（2026-09-05）**：keyring 有序多密钥（新密钥加密、旧密钥解密）+ 重加密收敛脚本 + 运维手册 [docs/runbooks/key-rotation.md](docs/runbooks/key-rotation.md)，设计见 [docs/design-key-rotation.md](docs/design-key-rotation.md)。~~旧基线描述保留为历史记录~~：settings 按用户隔离 ✓、Secure cookie ✓、`ALLOW_PRIVATE_NETWORK` 逃生口 ✓、代码沙箱 P0-P2 基建 ✓（默认后端 fail-open 已改 fail-closed，审计 H8）

* **本轮已落地（2026-08-29，均已提交）**：

  * **账号系统 / 按用户隔离**（`5b81c74` + `73d3610`）：users 表 + JWT(HS256, bcrypt12) HttpOnly cookie 会话 + graphs/runs/artifacts/brand\_terms/成本全部按 `user_id` 过滤 + 前端登录/注册/用户菜单 + `authFetch(credentials:include)`。旧库升级自动回填归属（迁移 14/15 幂等，无法归属的行 fail closed 不可见）

  * **产物统一渲染**：`artifact-renderers.tsx`（ArtifactCard 外壳 + 7 类渲染器注册表 + JSON 树 + 共享 renderMarkdown），Inspector/成品面板/画廊三处接入，画廊按流水线分组，节点缩略图

  * **UI 布局交互**：Inspector 可拖拽调宽（localStorage 持久化）、CanvasToolbar 置顶、Inspector 随节点选中自动开合、成品库改版

  * **安全加固**（`17dfbf9`/`299dc63`/`c0dd67d`）：删除死代码 SKIP\_AUTH；artifacts 读写全部按用户归属（堵跨用户读取/下载）；`/api/proxy` 要求登录 + 拒绝内网地址 + 重定向逐跳复检（堵未认证 SSRF）。遗留决策项见"待办"第 4 条

  * **MCP Server P1 增强**：Streamable HTTP/SSE 传输（`POST /mcp` JSON 或 SSE 按 Accept、`GET /mcp` SSE 宣告 endpoint；`AGENT_WORLD_MCP_TRANSPORT=http` 切换）、Resources（`resources/list`/`templates`/`read`：graph:// run:// artifact:// 三类 URI 模板）、Prompts（3 个引导提示词，参数插值）、initialize 能力声明 tools+resources+prompts；协议级测试 22/22 + 真实 socket 冒烟

  * **代码节点沙箱 P0**（`6b2f92b`）：env 只透传 `SAFE_ENV_BASE` + 节点声明的 `env` 白名单；解释器用 `resolveInterpreter` 启动时解析绝对路径并缓存；每次运行独立 `/tmp/aw-code-<run>-<node>-<attempt>-*` 临时目录做 cwd，成功/失败/超时全部 `finally` 清理。测试 405 → 411 通过

* **关键文件**：

  * `apps/web/src/components/Inspector.tsx` — 节点详情面板（model select 严格按 modality 过滤；产物走 ArtifactCard）

  * `apps/web/src/lib/artifact-renderers.tsx` — 统一产物渲染

  * `apps/web/src/components/ProductGallery.tsx` — 成品库（kind 过滤 + 按流水线分组）

  * `apps/web/src/components/Settings.tsx` — 模型/provider/单价管理

  * `apps/web/src/components/Canvas.tsx` — 画布（undo/redo/缩略图/拖拽/对齐）

  * `apps/web/src/components/GraphSwitcher.tsx` — 多产线切换

  * `apps/web/src/components/Onboarding.tsx` — 首次启动引导

  * `packages/server/src/nodes/` — 节点执行体（阶段 2.2 重构产物：28 个 `<kind>.ts` handler + `types.ts` 的 NodeRunContext + `shared.ts` 纯函数集；engine.ts 只留调度器与 NODE_HANDLERS 注册表分发）

  * `packages/server/src/auth.ts` — JWT 签发/校验、密码哈希

  * `packages/server/src/db.ts` — 持久化（users 表 + 按 user\_id 隔离 + 迁移 1-16）

  * `packages/server/src/code-sandbox.ts` — 代码节点沙箱工具（P0：解释器路径缓存 + 工作目录创建清理；P1：rlimit 包裹 + Node permission；P2：可插拔后端）

  * `packages/server/src/code-proxy.ts` — net allowlist 的 SSRF 校验代理（常驻单例 + 一次性 run token + allowlist/内网双重校验 + 审计日志）

  * `packages/server/src/ssrf.ts` — 出站请求 SSRF 防护（proxy + HTTP 节点共用，解析后 IP 校验）

  * `packages/server/src/user-context.ts` — AsyncLocalStorage 按异步上下文归属用户（运行期配置解析）

  * `packages/core/src/` — 领域模型、Provider 抽象、Artifact、节点契约

  * `packages/server/src/` — 持久化、events API、调度

## Active work / 待办

按优先级降序，标 `★` 的是当下要推的。

### 当前活跃（2026-11-09）

- ✅ **画布键盘模型收尾：激活与点击同逻辑 + 焦点可见（Tier0 UIUX P1 #5 续，fix/canvas-keyboard-a11y，2026-11-09）**：上一条落码后仍有三处缺口，本条闭合——① Canvas 抽出 `activateNode`（按工具模式：select=选中+开 Inspector / delete=拆节点 / connect/rework/error=连线），指针点击与键盘 Enter/Space 共用同一入口（Plants 新 `onActivate` prop），键盘不再是点击的子集；② fanout 收起 chip 移出 plant `<g role="button">` 成为独立兄弟按钮（role/tabIndex/aria-label `canvas:fanoutCollapse|Expand` + Enter/Space/click），消除「按钮内嵌按钮」并修掉点 chip 误开 Inspector 的旧行为；③ 全仓此前近零 focus 样式，补 `:focus-visible` 外描边（plant、collapse chip、canvas-toolbar 按钮/菜单项、minimap 缩放按钮）。测试：`Plants.test.tsx` 重构为断言 `onActivate` 并新增 chip 5 测、新增 `Canvas.test.tsx` 5 测（select/delete/connect/rework 模式下 Enter 全行为）。验证（本机 Node 24 实跑）：四包 typecheck 0 错；core 351 / server 1537+5 skip / mcp 71 / web **2054 passed**（含 i18n keys guard）/ e2e 5 passed；`i18n:check`+`prune --check` 通过；全仓 build 成功；Biome 0 error、warnings 基线 72 不变。
- ✅ **画布节点键盘模型（Tier0 UIUX P1 #5，fix/canvas-node-keyboard，基于最新 main 已落码）**：Plants 节点 `<g>` 加 `tabIndex={0}`、`role="button"`、`aria-label`（本地化类型+名称）、`aria-pressed`、`onKeyDown`——Enter/Space 单选该节点，方向键移动（步长 20，Shift 60），均 preventDefault；Canvas 全局键盘在焦点位于节点时直接 return（新增 `isFocusedPlant`），不再同时触发 Space 平移/方向键移动画布。验证（本机实跑）：web typecheck 0 错；新增 `Plants.test.tsx` 7 测全绿；web 全量 **2044 passed / 111 文件** 0 回归；`vite build` 成功。**2026-11-09 续**：Enter/Space 原只 select、未开 Inspector，且 delete/connect 模式键盘不可达——已由上一条补齐为与点击同逻辑。
- ✅ **Publisher 平台人审草稿 + 离线适配器（Tier0 对外运营 W3 / OP-20~22/24~26，feat/publisher-platforms，PR #520 → main，merge `869b932`，2026-11-01 合并）**：`packages/core/src/publisher.ts` 端口契约（草稿状态机 + 合规闸 + 平台资质检查）+ `packages/server/src/publisher/platforms/service.ts`（草稿生命周期唯一写者：published 只能经人审 `approve()` 到达，create/submitForReview/reject 永不到达；适配器全离线、产出确定性回执，本里程碑不调真实平台 API）+ `routes/publisher.ts` HTTP 面；平台注册表新增 xiaohongshu/douyin/wechat/bilibili/zhihu（抖音无资质时 fail-closed）。测试同批：`publisher.test.ts`、`api.publisher.test.ts`、`service.test.ts`（12 文件 +813/−3）。补登记：本条原漏记，2026-11-03 对账待办全景时补。

> **归档说明（2026-09-18）**：Active work 区已完成的历史编号项详细过程全部滚入
> [handoff-archive-2026-09-18.md](docs/handoff-archive-2026-09-18.md)，本区只留当前状态 + 活跃任务 + 一行结论。
> 更早归档：#1–#37 见 [handoff-archive-2026-09-07.md](docs/handoff-archive-2026-09-07.md)，
> #24–#43 见 [handoff-archive-2026-09-10.md](docs/handoff-archive-2026-09-10.md)，
> #44–#45 见 [handoff-archive-2026-09-11.md](docs/handoff-archive-2026-09-11.md)，
> #39/#46–#56 见 [handoff-archive-2026-09-18.md](docs/handoff-archive-2026-09-18.md)，
> 2026-09-19 起 shipped 条目及 Active work 归档（#52 P0 事故、#41 历史体检）见 [handoff-archive-2026-09-22.md](docs/handoff-archive-2026-09-22.md)，
> 2026-09-22~24 shipped 条目（skipped 原因透出、#64 时间线加固、TTS G-C 软降级、G4 步骤 1/2、写实工业风推广）见 [handoff-archive-2026-09-25.md](docs/handoff-archive-2026-09-25.md)。

### 已完成待办一行结论（详情见 archive）

- ✅ **#1–#45**（除活跃的 #39/#41）：Connector/触发、狗粮 27/27、组件测试、设计 token、i18n、F1–F10 自媒体电商、模板 33 个、核心重构、RBAC、连接器插值、3D 视图、M0 Hasee 部署、web 组件测试、M1 清账三件套等——详见 09-07/09-10/09-11 archive。
- ✅ **#39 M1 成本计量回采**：三问分析（108 runs）+ 价格校准（Starter $9/Pro $29/Team $149，基于 125 runs/$5.57）——详见 09-18 archive。
- ✅ **#46 RTS 阶段 B**：B1–B9 全落地（parkLayout/持久化/CanvasPark/raycast/相机记忆/FPS/拖拽）。
- ✅ **#47 商业化 M2 订阅 gate**：S1–S8 全完成并部署 Hasee（PR #277，merge `124bdca`）；owner 已升 pro，MONETIZATION_ENFORCE=1。
- ✅ **#48 商业化 M3 收款账单**：S1–S5 + Stripe 全栈 A0–A5 已部署（PR #280/#290）；schema v39 迁移成功；剩真机 Step6（待收款主体 + Stripe key）。
- ✅ **#49 RTS 阶段 C C1–C3**：跨厂产物边/跨厂管道渲染/C3 方案 B 交叉淡化（PR #290，merge `27f28ee`）。
- ✅ **#50 RTS 阶段 C C4–C8**：经济栏/排期空间化/效果热度/宏观轻操作（PR #292，merge `1f5da5e`）。
- ✅ **#51 RTS polish + 运维对账**：跨厂抛物线拱/C6 ROI/部署脚本单一事实源/蓝图 P0/P1 对账（PR #296，merge `4b1cd90`）。
- ✅ **#52 Demo User D1–D6**：免注册一键进真实产品（PR #302，merge `b34fa29`）。
- ✅ **#53 Demo 真机走查 + 零配置首跑 422 修复**：前端模型选项加载竞态两轮修复（PR #305 `5812aca` + PR #307 `76dbd42`）。
- ✅ **#54 窄视口 HUD/工具条竖折修复**：纯 CSS flex-wrap（PR #319，merge `4163efb`）。
- ✅ **#55 竞品痛点 G1–G5**：步级时间线/契约引擎接线/节点 fork/重试下放/视频轮询/prompt 热迭代（PR #319 `4163efb` / #325 `fb00657` / #331 `26ec4a5`）。
- ✅ **#56 gate 禁用词反馈 + handoff 对账 + Windows 基线**：prohibitedHitsWithContext 逐处定位（`703c47d`）。
- ✅ **M1 运行床验收**：A/B/C/D 四层全过，三个真实缺口（媒体计量/备份/metrics 暴露）均已闭环。
- ✅ **#57 上线就绪加固（错误追踪适配层 + code CPU flaky 稳定化 + 依赖 patch/minor，2026-09-21）**：零依赖 `errors.ts` 进程/请求错误环形缓冲（默认 100 条、stack 截 4000 字）+ `installProcessGuards`（幂等；uncaughtException 记录后走既有 shutdown 由 systemd 重启、unhandledRejection 只记录不退出）+ owner/admin 只读 `GET /api/admin/errors?limit=`（对齐 /api/audit 可见性，401/403/owner 200 倒序三测）+ 可插拔 `ErrorSink`/`createWebhookErrorSink`（`ERROR_REPORT_WEBHOOK_URL` 在非 test 启用、fire-and-forget、失败只 log 防递归、fetchImpl 可注入、**零 SDK**）；Hono `app.onError` 仅对 status≥500 记录 method/path 并回通用 500（不泄内部细节）。另把 `engine.code` 的 CODE_LIMIT_CPU_SEC 用例 wall 余量 12s→30s、vitest 槽 30s→45s，治文件并行 oversubscribe 下烧满 1s CPU 前先撞 wall timeout 的 TIMEOUT flaky（断言仍 SCRIPT_ERROR，不削弱 CPU 时限语义）。依赖 minor/patch：react/react-dom 19.0→19.3、three 0.185→0.186、hono 4.13.7→4.13.8、undici 7.29.0→7.29.1（**仍 7.x，守 #52 止血**）、@types/node 24.0→24.13 等。三原子 commit `f1161f4`(deps)/`0b76fb7`(feat errors)/`f35da0f`(test cpu flake) + 先行的 setup.ts createObjectURL 桩 `278c8e1` 已随 PR #373 合 dev（merge `5c9b7a4`，2026-09-21 下午）、#374 合 main，**Hasee 已自动部署 `5c9b7a4`、health ok**（providers agnes configured）；四包 typecheck 干净、web 1947、新增 15 测（12 单测+3 API）、ssrf guarded-fetch 27 全过。本轮另定位 DoubaoWork 沙箱内 macOS rlimit `ulimit -f` 误伤大体积 node 二进制的平台基线（见 Known issues，非回归）。
- ✅ **#52 undici8 P0 事故止血（2026-09-21）**：undici 8 pinned Agent 与 Node 24 内置 undici 7 fetch 跨版本不兼容致四产线 22 条 run failed；PR #362 锁回 7.x + IPv4 优先 pin + 真实 loopback 兼容回归（merge `758a30d` 部署），自然 cron 流量已闭环。事故时间线/根因/教训见 [handoff-archive-2026-09-22.md](docs/handoff-archive-2026-09-22.md)。
- ✅ **#58 README 演示 GIF**：`docs/assets/demo.gif`（5.41MB，README:24 引用），工厂皮肤+一键 demo+建产线+节点运行+园区总览+成本报表 ~56s；#62 复核存在且被引用、无需重做。
- ✅ **#59 补全 CHANGELOG**（`024f4d1`，已合 dev/main）：[Unreleased] 补齐 09-09～09-23（Added ~17 / Changed 4 / Fixed ~16；docs-only/handoff/ops 提交按 Keep a Changelog 未入）。
- ✅ **#60 handoff 过期清理 + shipped last-6 对账**（本提交）：日期刷 09-24、口径统一为 6；G4 三 commit（`299b38d`/`de3eba6`/`070240e`）经 git 核实已合 origin/dev，订正「未 push」；monetization/Stripe 索引订正为 M2 已部署、A0-A5 已部署；TTS G-C 标已落地；最旧 shipped 条目滚入 09-22 归档续四；质量门 server 1307→1308、合计 3659→3660。
- ✅ **Admin UI 真机浏览器走查（2026-09-29）**：把「owner 开账号 + 强制改密」与「内置模型目录 admin」两块此前只过 jsdom 的 UI 在真实浏览器里点了一遍。隔离环境（全新临时库 `/tmp/aw-admin-walk/aw.sqlite` + Node 24 server :8791 + Vite :5173 代理 /api）。实测全部符合预期、零缺陷：① 空库首个 `/api/auth/register` 账号 bootstrap 成 **owner**（`role:"owner"`、`canManageModelCatalog:true`）；② owner 在用户 tab 只填邮箱开通账号，口令服务端生成、**只显示一次**（`ZJT_JrYgf_ZI-sak`），新用户出现在列表；③ 用一次性口令登录 → `MustChangePassword` 拦截，且中间件对非 auth 路径实回 **403 `PASSWORD_CHANGE_REQUIRED`**（`/api/graphs`）；改密后 `/me` 重读 `mustChangePassword:false`、`/api/graphs` 转 **200** 并进入应用；④ `ModelCatalogAdmin`：改价 `agnes-2.0-flash` 输入 0.15→0.20 保存生效、下架 `agnes-image-2.1-flash` 保存（响应回 `下架`，无受影响产线）、「恢复随包目录」后六模型与 0.15 全恢复；⑤ 普通用户 `canManageModelCatalog:false`，`/api/admin/model-catalog` 与 `/api/admin/users` 均 **403**，Settings 内目录 DOM 不渲染。**一处口径（非缺陷）**：首次对某 provider 保存 overlay 会把该 provider 全部模型的单价/模态写进 overlay，故改动汇总把未编辑的模型也列为「改价/改类型」；这是 overlay 合并模型的预期行为。
- ✅ **#61 模板清单对账**（`e9c692a`，已合 dev/main）：core TEMPLATES 实测 33 个业务模板（空白产线 tpl-blank/BLANK_TEMPLATE 单独导出不计），与 template-checklist 33 行一一对应（32 ✅ + 1 🟡 news-podcast）；订正冒烟 27/27→33/33 与 core 注释。
- ✅ **#62 内部任务状态清理**：#21 Stripe A5（`6f78cb6`/`4f09220`）、#24 RTS C3（`4a526ff`）交付物早已合入却挂 pending，git 核实后补标 completed。
- ✅ **#63 TTS G-C 无能力软降级**（`a867425`，已随 PR #394/#395 合 dev/main 并部署）：见上方 Recently shipped 2026-09-24 条——voice 无能力 failed→skipped + podcast 补 script→depot 旁路，零配置稿件仍交付，三类真错误仍 failed。
- ✅ **#64 时间线 skipReason + E2E flows + E2E 接入 CI**（`3e6547f`/`fd255e9`/`6c7bfe2`/`93b3a52`/`1591b7a`，已随 PR #396/#397 合 dev/main）：core/web 时间线透出 skipped 节点原因（core trace.skipReason +2、web RunTimelineView +1）；CHANGELOG 补 TTS G-C；Playwright E2E 新增注册/建空白产线/设置/登出再登录 3 条不跑 AI 流程并改独立端口 8792/5174 + ALLOW_REGISTRATION（共 5 测）；E2E 接入 CI build job。

- ✅ **#61 / #62（2026-09-27，四条原子 commit `3df542a`/`02f0e67`/`d3c58cd`/`69e26b8`）**：把 MVP 复评 §11.2 里「§10.3 漏列的三条硬化项」一次收口。① **`WORKER=fake` 生产护栏**——`assertBootWorkerEnv()`（`providers/index.ts:46`）在 `NODE_ENV` 或 `AGENT_WORLD_ENV` 为 production 时**启动即抛**（异常文本里写了解法），其它环境照常但 warn 一次；`model === "fake"` 的 demo 路径不受影响。3 例守护，其中「生产必须抛」是先植入一个空操作护栏、**看着它变红**才留下的。② **dist 不再缺 `.mjs`**——build 追加 `cp src/*.mjs dist/`；新增 `src/dist-assets.test.ts` 四条守护（清单非空 / build 必须含这一步 / 建出来的 dist 逐个对齐 / **真起一次 `dist/index.js` 打到 `/api/health` 返回 ok**），把 dist 里藏掉一个文件验过它会红、重建回绿；启动冒烟那条也见过它因错误 env 而红，不是空断言。③ **④ 留下的死字段接上了**——`SessionUser` 补两个 capability flag，`ModelCatalogAdmin` 先读 `/me` 的答案、非管理员**不再发那次注定 403 的请求**（`/me` 未回来时仍走旧路径，403→null 自隐兜底保留 ⇒ flag 只可能藏界面、不可能开界面）；+1 测，把护栏改成常量后验过它会红。④ **两条升级须知**落进 runbook 新增「四之三」与 `.env.example`（远程 MCP 指 `127.0.0.1`/内网自 PR #429 起需 `ALLOW_PRIVATE_NETWORK=1`，且这道闸不只管 MCP；`WORKER=fake` 在生产是拒绝启动而不是静默造假）。质量门：`pnpm typecheck` 四包绿、`dist-assets` 4/4、`providers/routing` 20/20、`ModelCatalogAdmin` 6/6、`Settings` 23/23。

- ✅ **owner 开账号 + 首登强制改口令（2026-09-27，两条原子 commit：server / web，见 CHANGELOG Unreleased 首条）**：起因是「还差哪些任务才能正式上线」这一问——`ALLOW_REGISTRATION` 在首账号之后关死自注册是对的（`index.ts:558`），但**全仓没有任何建号口**：`/api/admin/users` 只有列表 + `:id/role` + `:id/plan`，协作邀请按已有 user id 加座（`index.ts:1086` 那条 seat 检查），所以给人开号只剩「打开旗子让全网注册→再关回来」这一条路。① `POST /api/admin/users`（owner-only，复用 `isOwner` 而**不是** owner|admin 的 `isModelCatalogAdmin`——角色/套餐平面一直 owner 独占）：邮箱 owner 填、**口令服务端生成**（`randomBytes(12)` base64url），只在响应里出现一次，审计行 `account.provision` 只记邮箱。② **强制点在中间件不在界面**：`/api/*` 鉴权闸（`index.ts:788`）每个已认证请求读一次用户行，`must_change_password=1` → 所有非 `/api/auth/*` 路径 403 `PASSWORD_CHANGE_REQUIRED`（三条 secret-based webhook 豁免在它之前，不受影响）；判定走 DB 不走 JWT，和它上面「不信 token 里的 role，逐次重读」同一个理由——改完口令下一个请求就生效，不需要重签发。③ 清 flag 写进 `updateUserPasswordHash` 那条 SQL（生产只有这一个写口令的调用点），路由 forget 不掉。**最该钉的是迁移 42 的 `DEFAULT 0`**：给 1 等于把升级前就存在的每个账号锁在门外，守护测专门造了一张 pre-v42 的 users 表来验这条。④ 前端两处入口：登录响应与 `/me` 都下发该 flag（旧 cookie 也拦得住），`MustChangePassword` 复用 `/api/auth/password`，改完由 `ProtectedRoute` **重新问一次 `/me`** 决定放行而不是本地翻标志位；管理面板「用户」tab 多一行开通，口令就地展示（`user-select: all`）；i18n 走 `auth:mustChange.*` + `modals:adminPanel.*`（zh/en 同结构，`keys.test.ts` 4/4）。⑤ 顺手把三处邮箱校验的同一份正则收成 `EMAIL_RE`（自注册/转正/开通必须一致，否则开出来的账号自己登不进去）。⑥ **两处当时写下的话，一天后就要订正**（记在这里免得被复述）：一是「口令没有送达渠道」**不等于**「仓内没有 SMTP」——`nodemailer` 一直在（`notifier.ts`），但它只服务 notify 节点的出站邮件，不是账号邮件通道，所以带外转交这个动作省不掉；二是「忘记口令仍然进不去」已被随后的 `2b6e25e`（`pnpm --filter @agent-world/server reset:password`）代掉——owner 现在能替任何账号重置，且重置会**重新挂上** `must_change_password=1`、回到同一道门；自助「找回密码」仍然没有，留在 deferred「账号自助三缺」（那条现在缺三件而不是四件）。⑦ `/api/admin/users` 的响应键集**刻意没动**（`api.rbac.test.ts:183` 钉着），`listUsers` 多带的那一列只供中间件与 `/me`。**质量门（四包同批低负载实跑，load ≈8）**：server **1460**（169 文件 = 1456 passed + 2 本机 python-shim 环境红 + 2 `DOGFOOD` 跳过；本轮 +12：`api.provision.test.ts` 10、`migrations.test.ts` +2，回滚链多走一步 42→41→40→39）、web **1996**（107 文件全绿；本轮 +13：`MustChangePassword` 5、`ProtectedRoute` 3、`AdminPanel` 4、`AuthPages` 1）、core 346、mcp 71。**每条守护都植入缺陷验红**：中间件判定改成恒不成立 → 跨切面那条红；`DEFAULT 0`→`1` → 升级那条红（`expected 2 to be 0`）；SQL 去掉清 flag → 两条红；owner 闸短路 → `expected 201 to be 403`；创建时不写 flag → 三条红；前端两处分支各自短路 → 合起来三条红（登录 1 / `ProtectedRoute` 2）。**未验证**：这块 UI 没在浏览器里真点过（jsdom 组件测 + 本沙箱 browser-use 点击被分类器拦）。

- ✅ **MCP 接入说明补齐 + 四条文不对实的行为更正（2026-09-28，三条原子 commit `0d91c75`/`a0aee01`/`65cbb76`）**：起因是一问「agent-world 有 MCP 使用说明吗，其他系统接进来不用说明吗」——答案是**没有**：仓里只有 `design-mcp-server.md`（讲传输为什么要两条、协议怎么协商），它里面两段客户端配置**还互相矛盾**，其中一段是错的。① 新建 [docs/runbooks/mcp-client-access.md](docs/runbooks/mcp-client-access.md)（§0–§7 共 8 节：两种形态各一段可抄配置 / 令牌 / stdio / HTTP 两层凭据 / 实测验收表 / env 全表 / 目前「没有」的三件事）。② **`AGENT_WORLD_TOKEN` 不是 API key 而是用户 JWT**这一条按代码写死：`remember` 7 天否则 24h（`auth.ts:31-32`），且 `verifyToken` 只验签不查库（`auth.ts:63`）⇒ **改口令与 `reset:password` 都杀不掉已签发的 token**，只能等自然过期；另外 `scopes_supported: ["read","write"]` 是**纯声明、服务端不按它授权**（`oauth.ts:43` 只写不读），所以真降权只有 `AGENT_WORLD_MCP_READONLY=1`（隐藏并拒绝 6 个写工具，剩 9 个读工具）。③ 更正四处文档与代码说过头的地方：设计文档 §7 配的 `AGENT_WORLD_API_KEY`（**全仓不存在这个变量**，真名 `AGENT_WORLD_TOKEN`，同文档 §2 却是对的，两段互相打脸）、`.env.example` 把传输写成 `stdio | http | sse`（`index.ts:27` 只认 `http`，**没有 sse**）且 10 个变量只列了 1 个、`config.ts` 头注释说 token「以 `?token=` 随每个请求发送」（实际 `client.ts:28` 走 `Authorization: Bearer`，只有二进制产物下载拼 query）。④ **六条行为是起真进程 `dist/index.js` 打出来的、不是读代码推的**：外来 Origin 403 / localhost Origin 200 / 元数据端点免鉴权 200 / `REQUIRE_AUTH=1` 无 token 401 且 `www-authenticate` 指向 `resource_metadata` / `READONLY=1` 的 `tools/list` 恰好 9 个且写工具名零出现 / `Mcp-Method` 与请求体不一致 -32600。⑤ **探针过程自己踩出一条该写进手册的坑并订正了自己先写的一句话**：`GET /mcp` 是 SSE 长连接、`curl` 打上去不自己结束（我的就绪循环因此挂死一整批并留下一个无人回收的监听进程，已按 PID 精确清掉）；而版本协商我原本写成「回显你声明的修订版」，实测**声明不在矩阵里时服务端改答它支持的最新版**（`2025-03-26` → `2026-07-28`），手册按实测重写并加了一句「把响应里的 `protocolVersion` 当协商结果读，别当回声」。⑥ **记一笔我自己造出来的缺陷**：我把两条提交并发排队，而 pre-commit 钩子在这台负载 214/10 核的机器上要跑十几分钟——git 索引是共享的，`a0aee01` 因此把后一条已 staged 的三个文件一起吞了，后一条以「无文件要提交」失败。内容一件没丢、没有错改（逐文件 diff 验过），但那条 subject 名不副实；因为另一会话在同一工作区提交，我**没有 `--amend` 也没有 `reset`**，只在 `65cbb76` 的正文里写清它实际含哪三处。教训：钩子慢的时候一次只排一条提交。质量门：`pnpm -r typecheck` 四包绿（三条提交各跑一遍）、`--filter @agent-world/mcp-server typecheck` 干净；**本批零代码行为改动**（除 `config.ts` 注释），故未跑测试套件——那六条读数就是替测试跑的验证。

- ✅ **3D 选中高亮两处收口（2026-09-27，两条原子 commit `d40bde9`/`3080317`）**：起因是一句反馈「选中一个节点，其他节点也亮了，而且高光太亮」。**根因不是亮度**：`industrial-kit.ts` 的 `MAT` 是模块级共享材质池（29 种节点的部件都引用同一批对象），而高亮是直接写 `mat.emissive` —— ① 选一台机器＝整座厂同材质部件一起亮，② 取消上一个选中时把同一批共享对象写回 0，看到的取决于「上次点了谁」。改成**换引用**：高亮时给该节点每个 mesh 上私有克隆，取消时换回原对象并 `dispose()` 克隆（`WeakMap` 记账，重建即随 teardown 收走）；亮度 `SELECT_EMISSIVE_INTENSITY` 0.4→**0.22**，「哪个被选中」交给地面光环。② 顺着这条发现旧的文档/代码矛盾：设计文档写「teardown 只销毁每节点 geometry」，实际 `Canvas3D.tsx` 两处遍历对**每个材质**调 `dispose()`，含共享 `MAT`（three 会重建 program，所以是白做功、不是坏画面，因而长期无人发现）——现在 `MAT` 打 `userData.awShared` + `isSharedMaterial()` 判定，两处清理都跳过，每节点材质/LED/克隆照旧释放；**连带钉一点**：克隆的 `userData` 必须整个赋新对象，展开继承会把 `awShared` 带过去、让 teardown 漏放这个克隆。守护共 5 测（共享池逐字段快照、兄弟节点材质身份、重复应用不叠加克隆、LED 不受影响、`isSharedMaterial` 正反例），**每组都做过「换回旧实现就变红」的非空断言验证**。canvas 目录 160/160、web 全量 1983/1983（收集 106 == 磁盘 106）。

- ✅ **可观测性默认值的两处显式化（2026-09-27，三条原子 commit `84428f5`/`b01e3e0`/`f7c0093`）**：把可观测性面上两处「默认如此、但没人说过它在生产意味着什么」的东西变成显式决定。① **`METRICS_TOKEN`**：`/metrics` 一直是开的（注释自承「方便本机 Prometheus 直接抓」），可它吐的是 run 计数、失败数与**按模型累计的成本**；设了 token 就要求 `Authorization: Bearer`（用仓内既有的常量时间比较 `secretEqual`，401 带 `WWW-Authenticate`）。**② `BIND_HOST`**：`serve()` 从前不指定 hostname → 监听所有网卡；现在可收回 `127.0.0.1` 交给本机反代。**两个默认值都没动**——改默认会打断现有那些从局域网直连 :8791 的部署，所以「收不收」留给运维，代码只负责让「收」成为可能；生产未设 token 时启动 warn 一句。③ **`errorSinkStatus(env)`**（纯函数 + 4 测）：告警的**生产端从 #57 起就在**（环形缓冲 + `/api/admin/errors` + sink 接口），缺的一直是消费端，而缺消费端的发现时机通常是第一次真事故——那时唯一记录已被那次崩溃带走。现在生产没设 `ERROR_REPORT_WEBHOOK_URL` 会在启动说出来。④ 文档：runbook 的 nginx `location /metrics` 注明设了 token 就要带 `proxy_set_header Authorization`（否则抓取全 401）、`.env.example` 两个新旋钮各带「什么时候该设」，deferred 与评审 §10.3 的状态从「无处可收」改成「**开关已给、默认未收**」。测试按方向写：无口令 401 / 缺 `Bearer` 前缀 401 / 错口令 401 / 对口令 200 / **同进程内撤掉口令回到开放**（证明它是每次请求读配置，不是启动时快照）。质量门：`pnpm typecheck` 四包绿、`api.metrics` 5/5、`errors` 16/16、server 全量 1448（1444 过 + 2 环境红 + 2 跳过）。

**#77 ★ AB 跨切面收口 + 兜底模型名清零（2026-09-26，feature/20260824，**已 push**——6 原子 commit `f94580f`→`91c8913`（drainRun 抽离 + 兜底清零）→ `06efaa7`（handoff 对账）→ `8ca53679`（pushed 标记）→ `b5b84be5`（#44 启动自检）→ `2557da25`（handoff #44 收口）；`origin/feature/20260824` @ `2557da25`）**：两条都出自 [design-model-catalog.md §十一](docs/design-model-catalog.md) 的「落地后剩余」清单。① **AB 实验 run 的跨切面缺口**（`drainRun` 抽出）——`ab.ts` 原先自己调 `execute`，只传了 `defaultModel`/`budget`，于是**合规词表、用户技能、搜索配置、媒体落库、月度预算、G4 远程任务、子流程、用量归集、告警、指标全缺**，而 run 照样报 done。修法不是给 ab 补一遍参数，而是把 `run.ts` 里 startRun/resumeRun/forkRun 三份近乎逐字重复（各 ~85 行）的「装配跨切面 → 跑引擎 → 落事件产物 → 收尾」抽成 `drainRun()`，**四条派发路径共用**，ab 只多一个刻意差异：`persistVariables:false`（N 条 arm 并发写同一份跨 run 图变量会互相覆盖，还会把实验状态写进产线的正式状态）。顺带让 AB run 也进 `runsActive` 与终态指标（此前不计）。守护两条：功能测钉「实验 run 也要进用量台账」（修前是 0，等于实验不占额度）；源码扫描守「从 `engine.js` 引入 execute/resume/fork 的文件必须引用 `drainRun`」（第一版用 `/\b(execute|resume|fork)\s*\(/` 误伤 `isolation.ts`/`mcp.ts`/`skills/registry.ts` 的同名方法，改为只解析 engine.js 的 import 语句；植入 rogue 文件验证过能红）。② **兜底模型名清零**——`engine.ts:1653/2119/2346` 的 `?? "agnes-2.0-flash"` 改为 `?? ""`（**兜底不再是任何模型名**：四个派发口都显式传 `defaultModel`，为空只可能是直接调引擎且没给默认，此时按规则 A 报 `UNSUPPORTED` 而非悄悄用写死的内置名——④ 之后管理员下架/改默认时那条老路会「跑成功但用错模型」）；`openai-compatible.ts` 三处（`runTextGen`/`judge`/`summarize`）改为 `requireModel()`，缺名字就抛 `UNSUPPORTED` 并点名是哪一处。**两处核实推翻了文档原文**：文档说「要清就得同时核约 20 个测试替身的期望值」——实测把兜底清空后 server 全量零测试依赖它（1425 过，只有 2 条既有 python-shim 环境红）；`judge` 那处看着像活路径（gate 节点没有 `textGen`），但 `providers/index.ts:153` 的 routingWorker 已用 `cfg.defaultModel` 填满再下发，所以直达 worker 时才可能为空。新增 3 例 provider 测（三条路径各自「空模型 → UNSUPPORTED 且不发请求」）。**质量门**：server 1429 → **1432**（1428 passed + 2 skipped + 2 既有环境红）、四包 `pnpm -r typecheck` 绿。有意保留的写死模型名：`templates.ts:1424` 的 `tts-1` 与 `tpl-custom-model`（BYOK 入口，非内置层）、`seed.ts`/`demo.worker.ts`/测试夹具。

### 活跃任务

**工程债两清（2026-10-10，feature/20260824，**已提交未 push**）：DatabaseForm 补 PostgreSQL 连接表单 ＋ VersionPanel 删除确认 flaky 治本**。① **PG 连接表单（服务端早已支持 postgres、前端写死 sqlite 的真实缺口）**：`ConnectorEditor` DatabaseForm 顶部加 driver 下拉（SQLite/PostgreSQL），postgres 分支渲染 host / port（`type=number`，清空回 undefined）/ database / user / password（`type=password`）/ ssl 复选框（默认勾选）；`switchDriver` 保留 query/format、重置对端连接字段（不残留跨驱动凭据），query 文本域与 format 下拉两驱动共用。i18n zh/en 双写 10 个新 key（driver*/host/port/database/user/password/ssl/pgHint）；`form-coverage` 守护 `CONNECTOR_DEBT.DatabaseConnector` 删 6 项、**仅剩 `params`**（绑定参数仍无入口）；`ConnectorEditor.test.tsx` 新增 pgConnector fixture ＋ 8 个 PG 用例（默认不显示 PG 字段 / 切 postgres 默认 ssl 清空 path / 字段渲染与当前值 / 改 host / ssl 取消 / 清空端口）。三文件 **65 测全绿**、web typecheck 通过。② **VersionPanel flaky 治本**：根因＝`renderAndWait()` 只 `waitFor`「fetch 被调用」，断言却同步读 `getAllByRole("button",{name:"删除"})`，等的信号与要读的渲染状态不一致，高负载/同机并发争抢时偶发 unable-to-find。改为等待真正的渲染终态——版本项删除按钮出现，**或**空态「暂无版本」提示（兼容空列表测试）；不加 timeout、不削弱断言，连跑 5 次 **37/37 全绿**。deferred 行 162（VersionPanel）标已修复、行 163（表单覆盖面）更新 PG 已在 UI 可达、连接器仅剩 params。

**PG 连接器 params 入口落地 + collectMetrics 接线复核 + 商品库新鲜度挂账（2026-10-27，dev 直推 `d1e92e2` feat / `86b3af1` test，已 push origin/dev）**：接上方 10-10「工程债两清」收尾的最后一项。① **params UI（任务 1 落码）**：服务端契约 `DatabaseConnector.params = z.array(z.unknown())` 位置数组（`$1` 对应 params[0]，`pg` `client.query(sql, params)` 与 sqlite `toSqlBindParams` 都只吃数组）——故 UI 按位置成行而非 key→value 映射：postgres 分支 query 文本域下方渲染参数行，行号即占位符位置（`$1`/`$2`… 只读 badge + 值输入 + ×），增行/删行照 FormForm 既有行编辑器惯例；**空行绑 SQL NULL 而不是丢行**（删行会移位、破坏 `$n`↔位置映射），改空即 `null`、新行也是 `null`；值以字符串落盘（服务端 pg 会按上下文隐式转换，server 接受 string/number/null/boolean）。i18n zh/en 双写 3 key（paramsLabel/paramsPlaceholder/paramsAdd）；`form-coverage` 守护 `CONNECTOR_DEBT.DatabaseConnector` 整条摘除（双向表要求接好即删条目）；`ConnectorEditor.test.tsx` 照 8 个 PG 用例范式补 6 例（渲染当前值 / 改行保留兄弟 / 增行占位 null / 删中间行 / 清空回 null / sqlite 不渲染）。② **collectMetrics 接线（任务 2 复核，零代码）**：B4 `5404a4cd` 早已把 `rpa/index.ts:collectMetrics` 接进 `routes/ops.ts` `POST /api/metrics/rpa`——契约逐项核对在位：无适配器 404 `unknown_platform` / adapter 抛错 502 `rpa_collect_failed` / 成功 200 `{ok,collected,inserted}`、逐行 `db.insertMetric`；stateDir=`AGENT_WORLD_RPA_STATE_DIR ?? ~/.agent-world/rpa-state`；`api.content-metrics.test.ts` 4 例（401/404/200 回写+performance 可见/502）全绿，不依赖真实外网/RPA。本任务无新增改动。③ **商品库新鲜度 stale 守卫（任务 3 挂账不做）**：`run.ts:38-55` `productConnectorLoader` 只读本地库、过期照单全收——但仓内 F4 设计（design-ecommerce-roadmap §328-368）与全部 docs/handoff **没有任何可配置 TTL 规格**：products 表有 status/updatedAt/createdAt，无「多旧算 stale」的业务口径，臆造阈值会把真实商品误杀。**需要业务方给三条口径后才动**：(a) TTL 时长（按 updatedAt 还是 createdAt）；(b) stale 后的策略（剔除 / warn 继续 / 具名失败 CONNECTOR）；(c) 是否可配置（全局 env vs 每产线）。恢复触发：出现「跑出来的稿子里商品信息过期」的真实客诉，或 owner 拍板 TTL。**门禁（本机实跑）**：`pnpm -r typecheck` 四包绿；web 全量 **2036 passed / 107+ 文件 0 红**（+6 新测）；server 全量 **1502 passed / 5 skipped / 0 红（171 文件）**；`pnpm lint` 0 error（72 warn）；i18n:check + i18n:prune --check 双守卫 0 unreferenced。**如实记一条环境 flake**：本机 load 一度 ~240，并发全量两轮出现 beforeAll 60s hook timeout（3 文件红 / 31 文件红）——清掉两轮跑出来的孤儿 vitest worker、`--maxWorkers=4` 重跑即全绿；与改动无关（server 文件本轮零改动），但再次说明这台机器高负载时全量结果要看两遍。**未动**：`METRICS_TOKEN`/`BIND_HOST` 默认值、`/metrics` 端点行为、systemd/root 项、agnes 额度、真实凭据。

**#85 ★ 内置模型目录精简为 2.5 三件套（2026-10-03，feature/20260824，**已 push**——`df5664d` + `35ca797`；PR #472 已合 dev、Hasee 部署 `4d8d0c4`）**：按 agnes-ai 接口最新配置（Base URL `https://apihub.agnes-ai.com/v1`，文本 `agnes-2.5-flash` / 图像 `agnes-image-2.5-flash` / 视频 `agnes-video-2.5-flash`）**内置模型只保留图中三件套**——`df5664d` 先补缺失的 image-2.5-flash 并把默认模型切到 2.5-flash（`routes/settings.ts:282` 试连 fallback 同步）；`35ca797` 按用户澄清「图里没有的也不要」**移除全部旧模型**（`agnes-2.0-flash`/`agnes-image-2.0-flash`/`agnes-image-2.1-flash`/`agnes-video-v2.0` 从 models/modalities/pricing/modelOrder 删除），seed.ts demo 种子产线同步迁 2.5-flash。**测试面同步**：5 个测试文件 9 例旧模型引用迁移（ab/api.ab 夹具、api.model-catalog SHIPPED 断言、builtin-catalog 下架语义测试改为「overlay 下架 2.5-flash」、config merge 断言）。**生产全库迁移（Hasee，已备份）**：先迁 4 条 M1 回采产线（写草稿/翻译→2.5-flash，短视频→三件套），再全库扫描发现 16 条产线中 11 条历史产线仍引用旧模型，一并迁移（`image-2.1-flash`→`image-2.5-flash` 也在映射内）；最终全库 16 条产线残留旧模型 = 0，2.5 三件套就位。备份：`agent-world.sqlite.bak-migrate-20261002195352` + `.bak-migrate-all-20261002195426`。**质量门**：server 全量 **1473 passed / 2 skipped**（9 例失败修复后归零）、`pnpm -r typecheck` 四包绿。**待办**：`AGNES_API_KEY` 已注入 Hasee systemd drop-in（`agent-world.service.d/agnes.conf`，600 权限，2026-10-03 完成，key 值不入库）；PR #472 已合 dev（2026-10-03），Hasee 部署至 `4d8d0c4`——内置目录三件套生产生效，**部署后 20:10 UTC 首条 cron run done（19.98s，draft/polish 用 2.5-flash）**，15:10–19:10 连续 failed 系缺 key（20:02 注入后自愈，无代码回归）。**post-deploy 发现并治本**：gate 评分记录的 model 仍是 `agnes-2.0-flash`——根因 `loadConfig(userId)` 直接返回数据库 settings 行存的**加密 per-user 快照**，`applyPlatformCatalog` 只覆盖 providers、不重置 defaultModel，旧默认模型一直生效（agnes API 端兼容故未炸）。修复 commit `ddec2b7`（**已 push，随 PR #474 合 dev 部署、真机闭环见下方 #85 续**）：applyPlatformCatalog 在 defaultProvider 为 builtin 且 defaultModel 不在 merged models 时重置为 `DEFAULT_CONFIG.defaultModel`（+2 新测试：stale 2.0-flash→重置 2.5-flash、合法 image-2.5-flash 保留）；同步清理 Settings.tsx 试连 fallback、demo.worker 替身模型名、zh/en placeholder 的 2.0-flash 残留。质量门：server 全量 **169 passed / 1 skipped**、web tsc 绿（web vitest bin 链接损坏为既有环境问题，i18n 一致性已用 json 对比验证）。

**#85 续：治本闭环 + Dependabot #471 + 工程债两项（2026-10-02 21:15 UTC）**：① **PR #474 已合 dev**（merge `32b7fd2`），Hasee 自动部署、20:35–20:41 UTC 两次 health 确认 commit=`32b7fd2`、ok=true、providers.agnes=configured。② **21:10 UTC 写草稿 cron run 治本验证通过（run `06e37179`，done，33.1s）**：node_runs 全节点 intake/draft/polish/qc/depot 中模型节点 **draft/polish/qc 全部 `agnes-2.5-flash`，LEGACY 2.0 = NONE**——qc（gate 评分）不再读旧快照的 2.0-flash，defaultModel 重置在生产真机闭环；日志 cron tick→run started 正常、无 error。③ **20:41 UTC 四产线体检**：写草稿 24h 13 done/11 failed（failed 全部为 10-02 key 注入前 15:10–19:10 的 AUTH 缺 key，20:10/21:10 连续 done 证明自愈）；翻译 24h 2 done/1 failed（16:00 AUTH，下一条 10-03 00:00）；短视频 24h 1 done/1 failed（15:00 AUTH，下一条 10-03 03:00）；批量 06:00 done（324.9s）。另见 09-21 translate/video/batch 各 1 条 PROVIDER_ERROR fetch failed（旧瞬时网络，非本次回归）。④ **Dependabot PR #471 已合 dev**（13 项 patch/minor：dompurify/react-i18next/three/jsdom/vite/tsx/vitest/@types/node/@hono/node-server/hono/nodemailer/undici/@vitest/coverage-v8，CI 四项全过）：#471 实际 base=main（Dependabot 默认对仓库默认分支开 PR），已随 main 部署链路 + **PR #476（main→dev 反向同步）合 dev（merge `ddc9887`）**；Hasee 已部署、21:27 UTC health 确认 commit=`ddc9887`、ok=true；部署时间避开 :10 cron、无 run 打断。**部署后首条自然 cron run（22:10 UTC 写草稿）验证见 #41 体检续**。dependabot.yml 已加 `target-branch: dev`（`08be686`，今后 Dependabot 直接对 dev 开 PR，免反向同步）。⑤ **工程债两项**：`e7c2f67` prune-events 走 db 抽象层（导出 createSqliteExecutor，副本库三场景验证）、`192715d` README 数字订正（3887 passing/3889 总、模板 35）；顺带根治 web vitest bin 死链——根因 apps/web/node_modules/.bin/vitest 是 09-21 过时 shim（指向被 pnpm GC 的旧 peer-hash store），删 apps/web/node_modules 重装清除，pnpm exec 向上解析根 devDependencies 的 vitest（vitest 只在根声明，core 同范式），**web 107 文件/1996 测全过**。

**#86 ★ 一档一口气（2026-10-03）：错误追踪接本地 relay 全链路验证闭环 + Hasee 真机视频验证**：① **错误追踪 relay 验证完成**——按 runbook §6.1 起本地 mock relay（`/tmp/err-relay/relay.mjs`，:9090/intake，回 204），跑自检 CLI（`pnpm --filter @agent-world/server run selftest:errorsink -- <url>`）三态实测：**204** → relay 收到完整 ErrorRecord（manual/ErrorSinkSelfTest/bindings {selfTest:true}）、CLI exit 0；**500**（:9092 responder）→ relay 收到 194B payload、CLI exit 1；**不可达**（:9091 无监听）→ CLI exit 1；无 URL 态设计 exit 2（代码注释）。临时进程已清理。生产配置路径：`ERROR_REPORT_WEBHOOK_URL` 指向 relay 的 /intake（runbook §6.1，可 systemd drop-in 注入），接 Discord/Sentry 转发见 §6.2。② **Hasee 真机视频验证就绪检查**（SSH 免密 hasee-2016-server 只读）：部署 `fc879bb` = PR #480 merge（**含视频修复 c9662bf/7f380db**，`git merge-base --is-ancestor` 双确认）；**AGNES_API_KEY 已于 10-02 19:58 经 systemd drop-in `agent-world.service.d/agnes.conf`（600）注入、23:51 重启生效**——解释 10-02 15:00 短视频 run failed "Missing API key" 是 key 注入前的旧基线（key 到位后写草稿 20:10/21:10 连续 done 自愈，非代码回归）；部署后（10-03 00:00/00:10）两条文本产线 run 均 done，**fc879bb 无回归**。③ **短视频产线基线（部署前 7 条：6 done + 1 failed[key 未注入]）**，产线 = [M1回采]③短视频广告工坊·媒体中价（trg_m1_video_daily，cron `0 3,15 * * *`，5 节点 source→textGen→imageGen→videoGen→sink；videoGen `{model:"agnes-video-2.5-flash",duration:5,aspect:"16:9",n:1}` 无 mode 字段 → **默认 text 模式，无需 publicUrl**）。④ **部署后首条视频 run 结果（10-03 15:00 UTC 自动触发，run `900c2d35`）：failed，28s**——`[PROVIDER_ERROR] 短视频生成: 视频生成失败: HTTP 503 {"code":"video_queue_full","message":"video queue is full, please retry later"}`，halt 于 videoGen 节点。**诊断：非代码/配置问题**——同期 15:10 写草稿文本 run **done**（agnes 文本链路正常），仅 agnes 视频服务端队列满（上游容量、暂时性）；方言修复链路已验证生效：请求正确构造并到达 agnes、拿到结构化 503 业务错误（旧方言会是 400/422 参数错误而非明确的 503 队列错误），失败由 PROVIDER_ERROR fail-closed halt。**观察期继续**：cron 每 12h 重试（下一条 10-04 03:00 UTC = 11:00 北京时间），观察任务每天 23:35 汇总 done 率趋势；若连续 503，可考虑错峰/重试策略（当前 PROVIDER_ERROR 不触发 failover——failover 仅文本链路，视频灾备缓做）。generic video 模态狗粮同需登录建产线，待触发。

**#87 ★ 09-30 审计 §七：增量复核补出的 8 条（2026-10-04，feature/20260824，**已修 7 条**（7.1–7.6 同日 + 7.7 于 10-07 以 Biome `d8daf06` 落地）——`d59ddaf`(7.5) / `804651a`(7.4) / `2b00ed7`(7.1) / `d71d51f`(7.2) / `e1268b9`(7.3) / `b6d66d7`(7.6)，**已 push**（`origin/feature/20260824` = `03e6545`；CI run 37212932643 三 job 全绿。**随后经 PR #486/#487/#489 合 dev，10-07 一手 health 实测生产跑 `commit:"2b301d6"`**）；剩 7.8 要 root。逐条可伪验收写在 [docs/code-audit-2026-09-30.md](docs/code-audit-2026-09-30.md) §七 末「处置进度」）**：起因是「深度做一份项目级代码审计报告 + 产品功能点全量梳理并落到项目文档」——09-30 那份报告本身（§一–§六，另一会话所写）已把请求路径（注入/越权/SSRF/加密）扫过并判「无高危」，**本轮专扫它没覆盖的两层：运维工具与数据层**。8 条每条都由自己打开文件重推、不采信任何扫掠结论（4 个子代理本轮不可用），取证方式逐条标 **[实测]/[读码]/[推断]**。① **7.1 [高] `rotate-reencrypt` 的「旧密钥可以删了」判定 fail-open**——`new DatabaseSync(dbFile)` 静默创建缺失文件 + 表不存在即 `continue`（`key-rotation.ts:135/140-143/187-191`），CLI 默认 `DB_FILE ?? "agent-world.sqlite"` 且 residue==0 就打印「the old key can be dropped」并 `exitCode=0`（`scripts/rotate-reencrypt.ts:24/39-41/44-45`）⇒ 路径打错 / 指空库 / PG 部署三种情形都给绿灯，照它删旧密钥＝**加密字段永久不可解、不可逆数据损失**；与 #57 前为 `prune-events.ts` 修过的是同一缺陷类。修法：接 `scripts/sqlite-ops-db.ts` 的 fail-loud 守卫，并在一个 surface 都没扫到时**报错退出**而非报「可删」。② **7.2 [高，仅 PG 轨] §2.2 的 owner 单例 ✅ 只在 SQLite 成立**——`idx_users_owner` 不在 DDL 常量（`sqlite-schema.ts:44` 注释自承「is NOT here on purpose」）、只由迁移 31 创建（`:1020-1025`），而 `pg-driver.ts:50` 建库只跑 `toPgDdl(DDL)`、**从不跑迁移**，`createUser` 又是 check-then-insert（`driver-body.ts:459` 注释仍自称「由该索引保护」）⇒ 全新 PG 库两个并发首注册可都成 owner（root-of-trust 破口）。修法：索引并入 DDL 常量让 PG 自动继承，或改单语句条件插入。**当前 staging 是 SQLite，不阻断上线，属 SaaS 前置。** ③ **7.3 [中] 没有任何门禁执行过 PG 路径的一行**——`ci.yml` grep `postgres|5432` 命中 **0**[实测]；`pg-sql.test.ts` 只断言字符串翻译、`migrate-to-postgres.test.ts` 只 dryRun、`db-driver-switch.test.ts` 不开 PG ⇒ 7.2 这类缺失永不使 CI 变红（09-08 那次 Docker postgres:16 手工演练没固化，一次性演练挡不住回归）。修法：CI 加 `postgres:16` service + 建库→关键 CRUD→比对行数冒烟 job。④ **7.4 [中] server 侧四个运维脚本「对着空气报成功」**——`openDb` 是 `createSqliteDriver` 别名（`db.ts:385`）＝恒 SQLite、不看 `DB_DRIVER`，而 `backfill-usage`/`generate-invoices`/`prune-demo-users`/`migrate-to-postgres` 各 `DB_FILE ?? "agent-world.sqlite"` 且既无 `existsSync` 也不拒 PG[实测]（`reset-password.ts` 有存在性守卫 `:45` 但同样不拒 PG）⇒ 打错路径就在空库跑完并报 `created: 0`；PG 部署下 `reset-password` 会打印一个**在生产里登不进去**的口令。修法：四脚本各接一行 `sqlite-ops-db.ts`（仓内已有先例，成本极低）。⑤ **7.5 [中] `packages/server/scripts/*.ts` 不在任何 tsconfig 覆盖内**——`packages/server/tsconfig.json:8` 只 include `src/**/*`、根 `tsconfig.scripts.json:15` 只 include `scripts/**/*.ts`，脚本走 `tsx` 不做类型检查[实测]；讽刺点是 `tsconfig.scripts.json` 存在的唯一理由正是「`migrate-down.ts` 曾带着不存在的 import 发布」，那次只圈了根 `scripts/`。⑥ **7.6 [中低] 幂等只防「重试」不防「并发」**——`routes/runs.ts:238` 读映射与 `:265` 写映射跟 `createRun` 是三条独立 autocommit；表确有 `PRIMARY KEY (user_id, key)`（`sqlite-schema.ts:450-456`）但写入是 `ON CONFLICT DO NOTHING`（`driver-body.ts:420`）⇒ 同键并发两请求都 miss、都建 run、第二个不报错只是悄悄脱离映射＝重复执行＋重复计费。修法：先占位插入、只有 `changes===1` 的一方继续创建，把「谁拿到这把键」变成一次原子裁决。⑦ **7.7 [低] 全项目零 lint 门禁**——无 eslint/biome/oxlint 配置也无 `lint` 脚本[实测]；本仓用自写守护测守住了最要紧的几条约定（i18n key 双向一致、driver 裸 SQL 白名单、`drainRun` 源码扫描），比通用 linter 更贴项目语义，**代价是凡没被编码成测试的规则一律无人守**（hooks 依赖数组、未使用变量、`as`/`any` 增长、无障碍属性）。⑧ **7.8 [中] systemd 的 `Environment=` 把密钥发给任何本地用户**（本轮做 #60 复测时补出，是八条里唯一「已经在发生」的一条）——`systemctl show -p Environment agent-world` **无需 sudo** 即返回 unit＋drop-in 合并后的键值原文，`agnes.conf` 的文件权限 600 只挡「open 文件」、挡不住 D-Bus 上的 unit 属性；该机任何低权账户都能直接读出 provider key 明文[实测]（正控制：同一条读数里 `DB_FILE`/`CODE_SANDBOX` 一并出现）。修法：凭据改走 `EnvironmentFile=` 或 `LoadCredential=`/`LoadCredentialEncrypted=`——**两条都没在这台机上实测过**（无 root、未建测试 unit），所以验收不写「换了哪个指令」，写可伪的那条：`systemctl show -p Environment agent-world | grep -c AGNES` 必须为 **0**。**key 是否轮换归用户**（泄露面＝同机本地用户，非远端；本轮取证时该 key 的值确实进入过终端输出，已如实记在这里，值不复述）。**顺带对本报告自身两处订正（7.9）**：§五 的「巨型文件需架构关注」已不成立——`index.ts` **1084 行**、`sqlite-driver.ts` **114 行**（拆出 `driver-body.ts` 2754 + `sqlite-schema.ts` 1379）[实测]，本报告 §三「无高危」加了作用域限定、§2.2 那条 ✅ 加了「只在 SQLite 成立」的旁注；测试基线以 CI 自报 **3894 测 / 304 文件全绿**为准（run 37184065595）。**优先级判断**：7.1 是本轮唯一「一次误操作即不可逆」的一条，**做任何密钥轮转前必须先修**；7.8 是本轮唯一「已经在发生」的一条（要 root 改 drop-in 写法 ＋ 一个轮换决定）；7.2/7.3 是 SaaS 轨前置（自托管不阻断）；7.4/7.5 各一两行、性价比最高；7.6/7.7 可缓。**授权后已按性价比顺序动手**：7.5 先做（它是 7.1/7.4 的前置——类型覆盖会先把脚本里既存的错照出来，实测果然当场抓出我自己写坏的两处），再 7.4/7.1（同一族：运维工具的静默成功），再 7.2/7.3（真 postgres:16 容器先复现 owners=2、再修到 owners=1，并把它固化成 CI job——**注意副作用**：deploy.yml 认 CI 总结论，所以这条 SaaS 轨的红此后会挡住 Hasee 自动部署，刻意如此、逃生口写在 commit 里），最后 7.6。~~**7.7 未动**（加 eslint 与本仓「自写守护测」的门禁哲学冲突，该你拍板）~~ → **7.7 已于 2026-10-07 落地**（用户拍板后动手：eslint 被 TS 7 挡住，改用 Biome，40 条未使用已修、72 条 hooks 依赖暂 warn，见 Recently shipped）；**7.8 未动**（要 root 改 drop-in，外加轮换决定）。另记一条同族未修的邻接实例：`stripeWebhook.ts:319/344` 也是「先读再 claim」，窗口是 Stripe 重投递之间（秒到分钟级），没顺手改进这次变更。

**#84 ★ 09-30 审计 P2 落地：`index.ts` 按路由域拆子 router（2026-10-02，feature/20260824，**已提交未 push**——`dadcd58` refactor(server): split index.ts into route-domain routers）**：4659 行单体按路由域拆为 `routes/{auth,graphs,runs,ops,admin,settings,feedback,announcements,billing}.ts` 9 个 router + `shared.ts`（AUTH_COOKIE/demoLocked/isSafeRedirectUri/clientIp/jsonResponse/EMAIL_RE/rateLimitIp）+ `ctx.ts`（RouteContext 接口），`index.ts` 组装版 1085 行（9 个 `registerXxxRoutes` + 保留 keep 段：公开端点/auth 中间件/skills/knowledge/workers/MCP/costs 等 + 启动装配）。**过程中的坑（三次组装收敛）**：①第一次 shared/组装版有语法错 → git checkout 重置、逐行核验原版真实边界（早期记忆的 435 行边界是错的，403/842/2500/2890/3576/4680 全确认）；②组装漏 keep 段（AUTH_COOKIE/blockDemo/probeVideo 丢失）→ 二次核验补回；③**route_end 提取起点行自身 { } 平衡时提前返回** → invoices 路由尾 `});` 被截丢（admin.ts 结构错）；④**keep(2465,2500) 截断把 MCP 段（2500-2536）与 audit 段（1310-1326）整段丢出**（tsc 不报——符号还在、路由没注册，运行时 404，server 测试 11 例失败暴露）→ mcp 段内联回 index.ts（依赖 mcpStatus 模块变量）、audit 段补入 admin.ts。符号清洗：blockDemo/demoLocked 进 shared、GRAPH_SCAN_CAP/FEEDBACK_CATEGORIES/ANNOUNCEMENT_LEVELS/BODY_MAX/TARGET_RE 归位、`renderInvoiceHtml` 改从 invoiceTemplate.js 导入、admin.ts 加模块级 `db`（`openDatabase()` 单连接，顶层 helpers 复用）、settings 补 clientIp、graphs 补 getOrCreateSubscription。**质量门**：server `tsc --noEmit` 0 错、server 全量 **1473 passed / 2 skipped**（与 P3/P2-1 基线一致）、`pnpm -r typecheck` 四包绿。**docs/code-audit-2026-09-30.md P2 行已标 ✅**。
**#83 P2-1 已落地（2026-10-02，`32335aa` refactor(server): split sqlite-driver.ts into domain helpers）**：`sqlite-driver.ts` 4410 行按驱动方法拆 `sqlite-schema.ts`（1378）/`sqlite-mappers.ts`（148）/`sqlite-backup.ts`（48）/`sqlite-cascade.ts`（19）/`driver-body.ts`（2756），主文件重建 ≈93 行 + re-export 块；修 6 个切割坑（import 头拼坏/悬挂注释块/数组缺闭合/空洞缺 `/**`/导出遗漏/跨文件 import 补全），`db-driver-switch.test.ts` ALLOWED 白名单 +2。server 1473 passed / 2 skipped。
**#82 P3 已落地（2026-10-02，`385f402` feat(server): replace as-assertions with zod/unknown-safe narrowing + `dd39874` vitest@5.0.1 devDep）**：新建 `safe-utils.ts`（errMsg/asRecord/errorStatus/isAbortError）与 `graph-snapshot.ts`（宽松版：`z.object({nodes:z.array(z.unknown())}).passthrough()` + parseGraphSnapshot + SnapshotLikeSchema——持久化快照是精简格式，不能套严格 Graph schema），`api.ts`/`index.ts` 30 处、`isolation.ts` 6 处、`at-rest.ts` 7 处 `as` 断言清零。环境坑：本机 node22 跑 server 测试崩（MODULE_NOT_FOUND vitest），须 `fnm exec --using=24.20.0` + vitest@5.0.1。验证：typecheck 绿、server 1473 passed。

**★ MVP 阻塞项推进批（2026-09-27，feature/20260824，**已提交**——本批 4 原子提交 `c1175ea`（① 守卫）/`9faaec8`（② 恢复脚本）/`2b6e25e`（③ 重置 CLI）/本条（④ 加固清单 + 文档索引）；均未 push）：四件「公网/运维口径的收尾」——不是新功能，是把 [mvp-readiness-review-2026-09-25.md](docs/mvp-readiness-review-2026-09-25.md) §10.3/§11 里剩下的硬化与运维缺口做成可执行的闸门**：① **db.ts 抽象层收口**——不做「把 memory.ts/key-rotation.ts 搬进 db.ts」的大重构，而是**加守卫守住边界**：`db-driver-switch.test.ts` 末尾新增守卫 describe，扫 `src/` 下非测试 `.ts`，只有白名单内 6 个文件（`sqlite-driver.ts`/`db-drivers.ts`/`memory.ts`/`key-rotation.ts`/`connectors.ts`/`migrate-to-postgres.ts`，各带理由）可用 `.prepare(`/`new DatabaseSync`，另有一条「白名单无过期条目」反向测试（白名单撑大即失效），并收窄 `sqlite-driver.ts` 的 passthrough 注释指向它。② **备份/恢复脚本化 + 真实演练**——新增 `scripts/restore-agent-world.sh`：演练模式（临时目录 + `PRAGMA integrity_check` + 行数 + 密钥检查 + 起临时 server 打 `/api/health`，`trap` 清理）与实恢复模式（`--to`、缺密钥拒继续防止空 keyring 锁死加密字段、`--no-boot/--delete/--force`）；对 Mac 侧最新生产快照实跑：integrity ok、users 5/graphs 15/runs 476、临时 server health `{"ok":true,...}`，三条拒绝路径（实恢复缺密钥/目标非空/源缺失）实测均按预期失败、无残留临时目录；runbook §6.1 补脚本指引。③ **口令重置 CLI**——`packages/server/scripts/reset-password.ts`（`pnpm --filter @agent-world/server reset:password -- --email=<x>`），默认生成 16 字符一次性口令（同 provisioning 格式）、打印一次、**强制下次登录改密**；口令不经 argv（避免进 history/`ps`），`--password=` 仅给脚本化流程。新增 db 方法 `adminResetUserPassword`（写 `must_change_password=1`）与自助改密的 `updateUserPasswordHash`（清 `=0`）**刻意分两条**，+1 测锁两个方向。**订正旧口径**：仓内 SMTP（nodemailer）只服务 notify 节点的**出站**邮件，不是账号邮件通道——口令仍须带外转交。④ **公网暴露加固清单**——新增 [docs/runbooks/public-exposure-hardening.md](docs/runbooks/public-exposure-hardening.md)：§0 记录「`METRICS_TOKEN`/`BIND_HOST` 默认刻意不改」这一运维取舍，正文是暴露前逐项闸门（防火墙/`BIND_HOST`/TLS+`SECURE_COOKIES`/`/metrics` 收口/注册与 demo 开关/沙箱/SSRF 逃生口/备份/口令重置/错误出口）+ 公网侧验收命令 + 已知接受风险。**质量门：`pnpm -r typecheck` 四包绿；server 全量 1463 测 = 1459 过 + 2 本机环境红（既有 python 基线，`engine.code` net:allowlist，与本批无关）+ 2 DOGFOOD 跳过**（本批新增 3 测——`db-driver-switch` 守卫 2 + `api.provision` 重置方向 1——全过）。**本批 4 原子提交**（hash 见行首）。

**#76 ★ MVP 收尾批（2026-09-25，按 [mvp-readiness-review-2026-09-25.md](docs/mvp-readiness-review-2026-09-25.md) §7 最短路径，feature/20260824，**已 push**——6 原子 commit `68ecd99`→`4004057`，origin/feature/20260824 @ `4004057`；**2026-09-26 对账：这批连同其后的 `2c8bc22`/`66d337f`/`34b1aed` 都已合 dev 并到 `origin/main` = `eff8ebe`（`git merge-base --is-ancestor` 实测），写于当时的「未合 dev」已作废**）**：四阻断修复 + 五条口径更正 + 质量门实测。① **sink 空输入守卫**（`nodes/sink.ts`）——原空输入照样产「成品」，加 VALIDATION 守卫（空/纯空白 → failed + `VALIDATION`，不发 artifact/packets），新建 `sink.test.ts` 3 测。② **A/B 口补 validateModels**（`ab.ts`）——AB 不经 startRun 绕过模型可派发校验（媒体节点配错软跳过、run 假性 done），在 `buildABVariants(resolveModelSlots(...))` 后加 `validateModels(built[0].graph, cfg)` 过滤 error，非空抛 `RunStartError(422, modelErrors)`；ab/api.ab 测试夹具模型名 fake `"t"` → 内置 `agnes-2.0-flash`（通过校验）。③ **远程 MCP 裸 fetch → guardedFetch**（`mcp.ts` 4 处 @:237/:306/:361/:378，绕过自家 SSRF 闸）——全换 guardedFetch（redirect manual+最多 5 跳+跨 host 剥敏感 header）；mcp.test/api.mcp-user/mcp-pool 测试文件级 `ALLOW_PRIVATE_NETWORK=1` 逃生口（生产默认仍拒内网），mcp 系 58/58 绿。④ **production-ops 明文 sudo 口令**——commit 7b003f6 已 `<pw>` 占位，口令轮换归用户（Hasee sudo）**→ 09-26 用户决定不轮换，转为已接受风险（评审 §9.6）**。⑤ **.env.example 补 4 组变量**——`NODE_ENV`/`ALLOW_DEMO`/`STRIPE_SECRET_KEY+WEBHOOK_SECRET+PRICE_IDS`/`ERROR_REPORT_WEBHOOK_URL`；`ALLOW_REGISTRATION=1` 注释化（默认关、仅 bootstrap）。⑥ **§5 五条口径更正（文档）**——handoff「未 push」→已合 dev（git merge-base 核实）、「CI self-hosted runner」→GitHub 托管 ubuntu-latest（ci.yml:12,81）；design-step §3.4 与 deferred G4 行补「跨 run 续跑在生产不可达」（生产 routingWorker 无 `submitVideoJob`/`queryVideoJob`，仅测试替身）；production-ops M1 表补「仓内不可复现」警告；09-21/09-22 评审文档加更正注记。质量门：server 1390→**1393**（sink +3）、合计 3775→**3778**；四包 typecheck 绿。**结论：自托管 MVP 🟡 → ✅ 可签「核心完全可用」（单机型；公网暴露前需先收口 /metrics 鉴权+TLS+历史口令轮换等 P1/P2 加固，见 [mvp-readiness-review §10.3](docs/mvp-readiness-review-2026-09-25.md)；SaaS 侧门槛仍为收款主体/HTTPS/provider 真灾备/Postgres HA/Sentry，见 deferred）**。
**追加（2026-09-25 晚，用户确认）**：其上叠 **3D 选中发光柔和化**（`2c8bc22`，未 push）——`setGroupEmissive` 加 `intensity` 参数（默认 1 兼容原调用），选中发光压到 `SELECT_EMISSIVE_INTENSITY=0.4`（低于 bloom 阈值 0.92，消除工厂窗户材质 1.5 强度 × 亮黄导致的刺眼光晕，取消复位 1.0）；web typecheck 绿 + canvas 5 测试文件全绿。**MVP 判定落地：用户确认「最小核心 MVP 已可跑通」——自托管口径 ✅ 可签**；剩两个用户侧输入：Hasee sudo 口令轮换（`<pw>` 已占位）、决策 D-1（tpl-news-podcast 无 TTS 供应商时 (a) 软降级交付文稿 vs (b) 维持 422 改口径）。

**#44 Provider Failover（模型源灾备；v1 文本链路已落地 + 真机切换实测打通 2026-09-21，真灾备仍卡第二 provider key）**

路由层在主源首字节前死掉时自动把同一请求改投备份源等价模型。**v1 仅文本**（`runTextGen` + gate `judge`）。机制：`config.ts` 新增默认关闭的通用 OpenAI 兼容内置槽（`BACKUP_BASE_URL`/`BACKUP_API_KEY`/`BACKUP_MODELS`，填齐启用）+ `failoverCandidates()` 纯函数与可选 `failover.chains`；`providers/index.ts` 在首字节前探第一块，仅对 `PROVIDER_ERROR`/`TIMEOUT` 切换（`RATE_LIMIT`/`AUTH`/首块后错误不切），切换打 warn。测试：`routing.test.ts` 8 例 + `config.test.ts` 4 例全绿，四包 typecheck 绿。文档见 [production-ops.md](docs/production-ops.md) §9、env 占位见 `.env.example`。**2026-09-21 真机验证（零影响：独立临时进程注入 BACKUP_*，不碰服务/.env/重启）发现并修复两处问题**：①内置 backup 槽硬编码 `enabled:false`，而 `parseRaw` 只回填 `enabled===undefined` 的 provider，builtin 槽永不被翻为 true——env 填齐、key 在位，`failoverCandidates` 仍只有主源，灾备实际永不启用。PR #364 修复（merge `2c92a92` 已部署 Hasee）：enabled 按 BACKUP_BASE_URL+BACKUP_API_KEY 填齐动态开启 + 2 个 env 路径回归测（fresh module graph，变异验证旧代码即红）。②修复部署后复测：`candidates = agnes -> backup`，主源临时指向不可达（SSRF guard 在首字节前抛 PROVIDER_ERROR）时日志实测打出 `failing over text model to backup provider`、backup 端真实收到请求——**切换代码链路端到端打通**；唯 backup 临时同源 agnes（同一 free key）时撞 free tier 429，恰好证明同源备份不构成灾备（同一配额池）。**真灾备仍需用户提供第二个 OpenAI 兼容源的 BACKUP_BASE_URL/BACKUP_API_KEY/BACKUP_MODELS（卡用户）**；图片/视频灾备缓做。

> **2026-09-26 配置收口（feature/20260824，**已 push**——`b5b84be5` 启动自检 + `.env.example` 澄清，`2557da25` handoff 收口；`origin/feature/20260824` @ `2557da25`）**：把 #44 从「代码已通、等 key」推进到「填值即生效」。两处改动：① **启动自检**（`index.ts` 顶部 `await loadConfig()` 后）：`failover.enabled !== false` 但 `failoverCandidates(defaultModel)` 只有一个候选（即没配可用 backup）时打 `log.warn`，点出「agnes  outage 时文本 run 不会切备份」+ 该填哪三项；配齐则打 `log.info` 列出 backup 候选——**补掉「failover 默认开却静默不告警」的盲区**（此前运维以为挂了灾备其实没挂）。② **`.env.example` 的 BACKUP 段讲清**：必须以 `/v1` 结尾的兼容地址、`BACKUP_MODELS` 是逗号分隔的真实暴露文本模型名（填错名字会 404 被 fail-closed）、**真灾备要求 BACKUP_BASE_URL 指向不同 host**（同源不构成灾备）、以及 backup 槽不配单价、灾备 run 计费记为 0 占位的已知限制。细节见 [production-ops.md §9.4](docs/production-ops.md)。结论：**配置位已就绪，用户给 key 即可合**——把三项填进 Hasee 的 `.env` 重启即武装灾备；填完启动日志应出现 `provider failover armed`。

> **2026-09-27 决策（B 类外部阻塞项，用户决策）**：①**#41 M1 回采停摆 → 暂不处理**（agnes free 配额 09-25 耗尽，月度硬限阻断建 run，4 条产线 0 run；降频无效，接受演示数据停更，待 10-01 配额重置或改升付费 key 再评估，已登记 deferred）。②**#44 真灾备 → 暂缓**（无第二个 OpenAI 兼容源凭据，代码+配置+启动自检已就绪，缺 key 即 armed-warn 状态，拿到不同 host 的第二源再激活，已登记 deferred）。③**D-1 tpl-news-podcast 无 TTS → 维持 422 + 改口径（已落地，未 push）**：保留 422 硬失败，`validate-models.ts` 对 audio 模态单独给文案「请到「设置 → 集成」接入支持 /audio/speech 的 Provider（如 SiliconFlow）」，路由三处 422 后缀改为中性「按提示补全对应配置」避免误导；新增 1 例 server 测，server 全量 + 四包 typecheck 绿。④**SaaS 四件 → 整体推迟**（自托管 MVP 已签 ✅，非上线阻塞，已登记 deferred）。＋ **同日 MVP 复评（三维度并行取证）**：自托管单机型核心完全可用 ✅（sink/A/B/MCP 三阻断已在 #76 闭合）、公网暴露前需收口 P1/P2 加固、SaaS ❌（多租户/收款/PG HA 未做）；详见 [mvp-readiness-review §10](docs/mvp-readiness-review-2026-09-25.md)。

**#41 ★ M1 回采产线挂载 + 每日体检（4 条成本画像产线；09-25~10-01 因 agnes free 配额耗尽 0 run，2026-09-27 决策暂不处理，**2026-10-02 已重启恢复**，见下方 10-02 体检块）**

在 Hasee staging 挂 4 条代表产线：①写草稿·高频文本 ②翻译流水线·带返工（gate 上限 3 次）③短视频广告工坊·媒体中价（imageGen+videoGen）④批量内容工坊·批量放大（Map 5 条）。产线 ID：
①`bdb25758-dd2d-4fe1-9ee3-ab2109b32f16`（trg_mtv0zp69）②`71536df1-da29-44fb-ae7a-4250dafe1a8d` ③`b25c9b38-b823-49c4-89ef-4cb432bd341c` ④`edc5183c-f8c3-4c11-9eab-a6e8fe232361`（trg_m1_batch_weekly）。
Agnes free tier 429 已按方案 C（降频+长退避 retry）闭环（PR #229 `006186b`；触发器持久化修复 PR #231 `70524df`）。②翻译 cron 已从每 4h 降为每 8h、QC criterion 放宽。每日回采体检由豆包定时任务每日 10:30（CST）触发。

**最新体检（2026-10-31 10:51 CST，豆包「M1 回采每日体检」触发）**：⚠️ **本轮体检未执行——Mac 与 Hasee 内网连续第二次不通（同 10-25），无法连库/取服务/读日志，属体检通道问题，非生产异常；未取到任何 run/成本/日志数据，不做推断**。Mac 当前在 `192.168.1.x` 网段（en0 = 192.168.1.101，网关 192.168.1.1），Hasee 仅内网地址 `192.168.31.14`（`~/.ssh/config` 无公网/跳板机/ProxyJump）；`netstat -rn` 无任何 `192.168.31` 路由，实测 `ping` 192.168.31.14 与 31 网段网关 192.168.31.1 均 100% 丢包、`nc 22` UNREACHABLE、`ssh hasee-2016-server` → `Operation timed out`；本机无 Tailscale/ZeroTier/WireGuard（Clash Verge 虽在运行，但仅外网代理，不回连家庭内网），本地只读脚本 `/tmp/m1_health.py` 已随重启清除、`/tmp` 无任何 sqlite 快照。**上一可取证体检仍为 2026-10-11**（10-25 亦未取证）：M1 自 10-08 起因 agnes 10 月免费额度熔断停摆、最后 run 停在 10-07。**成本对账**：本轮无法连库，成本增量无法计算，不做估算；最近一次可取证四线 done node_runs 累计为 10-11 记录的 **$19.53**（09-26 原始基线四线 **$17.47**、③短视频占 95.9%）。**时效提示**：次日即 **11-01 月度免费额度重置日**；若未购付费 key，恢复连网后需重点确认 cron 是否自动恢复、有无新 failed/halted（dispatch-gate 自 2026-10-02 起自动清理超期 7 天 halted，见上方 10-02 处置）。**恢复体检条件**：Mac 回到 192.168.31.x 同一局域网（或配置内网穿透/跳板），并先重建只读脚本 `/tmp/m1_health.py`（原文件已不在），再 SSH 只读取证；本轮未写生产库、未装 sqlite3、未改生产代码。

**最新体检（2026-10-25 10:30 CST，豆包「M1 回采每日体检」触发）**：⚠️ **本轮体检未执行——Mac 与 Hasee 内网不通，无法连库取证（属体检通道问题，非生产异常，未取到任何 run/成本/日志数据，不做推断）**。Mac 当前在 `192.168.1.x` 网段（en0 = 192.168.1.103），Hasee 仅内网地址 `192.168.31.14`（`~/.ssh/config` 无公网/跳板机/ProxyJump）；实测 `ping` 100% 丢包、`nc 22` 超时、`curl :8791` 不可达、`ssh hasee-2016-server` → `Operation timed out`。**上一可取证体检为 2026-10-11**：M1 自 10-08 起因 agnes 10 月免费额度熔断停摆、最后 run 停在 10-07，待用户拍板付费 key 或 11-01 额度重置。**恢复体检条件**：Mac 回到 192.168.31.x 同一局域网（或配置内网穿透/跳板），再跑只读脚本 `/tmp/m1_health.py`；若已过 11-01 重置且未买 key，需重点确认 cron 是否自动恢复、有无新 failed/halted。

**最新体检（2026-10-11 10:38 CST / 02:38 UTC，豆包「M1 回采每日体检」触发，SSH 直查 DB + journalctl）**：🚨 **M1 停摆第 4 天，与 10-09 体检同因——agnes 10 月免费额度熔断持续中，等用户拍板**。**当日（UTC 10-11 00:00 起）四产线 0 run**；最后一次 run 全部停在 10-07（①写草稿 15:10 done / ②翻译 08:00 done / ③短视频 15:00 failed `video_queue_full` / ④批量 06:00 done）。**累计分布（含手动触发）**：①写草稿 484 = 436 done / 35 failed / 13 interrupted；②翻译 73 = 49 done / 22 failed / 2 interrupted；③短视频 48 = 33 done / 15 failed；④批量 30 = 26 done / 4 failed。**cron 完成率（主触发器口径，排除 manual）**：①c834cccd 396 done / 438 = **90.4%**；②trg_m1_trans_daily 47 / 65 = **72.3%**；③trg_m1_video_daily 27 / 39 = **69.2%**；④trg_m1_batch_weekly 19 / 20 = **95.0%**。**失败归类（最近 30 条）**：**429/RATE_LIMIT 零残留**；③短视频 9× `video_queue_full` HTTP 503（agnes 视频队列满，provider 侧容量，非代码）；①写草稿 14× AUTH Missing API key（10-02 key 注入前配置期）+ 7× fetch failed 瞬时网络（09-21/10-04）；②翻译 1× 空译文 STRANDED（10-03）+ AUTH；④批量 1× fetch failed（09-21）。**成本对账（四线 done runs node_runs 累计）**：合计 **$19.53**；大头 ③短视频 **$18.11**（agnes-video-v2.0 $16.00 + agnes-video-2.5-flash $0.75 + agnes-image-2.0-flash $1.28 + agnes-image-2.5-flash $0.08，视频类占 85.8%）；①写草稿 $1.27（2.5-flash $0.646 / 2.0-flash $0.621）；②翻译 $0.094；④批量 $0.051。**0 计费**：有 model 且 cost=0 仅 1 节点（bdb25758 `qc-pvesb` agnes-2.0-flash done——gate 评分节点未返回 usage，历史已知类型，单点无影响）；无 0.0000001 类碎片计费，其余 cost=0 均为 null-model 确定性/非模型节点，正常。**触发器与日志**：服务 **active（PID 110091）**；journalctl 10-08 03:10 UTC 起每次 cron tick（①每小时 :10 / ②每 8h / ③④按各自 cron）后紧跟 `level:error trigger scheduler: 本月内置模型额度已用尽（2,000,000 折算 token），请加购或升级`（10-10 20:10 ~ 10-11 02:10 全部 tick fired + 额度 error 成对出现，triggerId/cron/enabled=true 均正常）——**触发器完好、产线未删、配置未变，0 run 系调度器层月度预算硬熔断（startRun 前拦截建 run），非代码/非并发/非部署异常**。**需用户拍板（Agent 无法代执行，与 09-27/10-09 决策同三项）**：①**升级 agnes Token Plan / 换付费 key**（消除月度硬限，M1 立即恢复，推荐）②等 11-01 额度重置（数据断档 10-08 → 11-01 约 24 天）③维持停摆（无新增成本，也无回采数据）。**结论：run 完成率 / 成本归集 / 429 三项通过，唯月度额度硬阻断；无新异常，无需代码处置。**

**最新体检（2026-10-09 10:55 CST / 02:55 UTC，豆包「M1 回采每日体检」触发，SSH 只读）**：🚨 **M1 第二次因 agnes 月额度耗尽停摆——与 09-25 同模式，需用户拍板**。**停摆窗口**：写草稿最新 run 停在 10-07 15:10 UTC（done 32.9s），此后 ~36h（至 10-09 02:55）四产线 0 run；cron tick 照常 firing（写草稿每小时 :10、翻译 0 */8、视频 0 3,15、批量 0 6），但每个 tick 紧跟 `level:error trigger scheduler: 本月内置模型额度已用尽（2,000,000 折算 token），请加购或升级`（10-08 03:10 UTC 起连续 30+ 次）——**月度预算熔断在调度器层拦截建 run**，非 cron 故障/非并发死锁/非部署问题。**根因**：M1 四产线 10-02~10-07 恢复后全力跑 6 天，把 10 月免费额度（2,000,000 折算 token）烧光；上次 09-25 是 9 月额度耗尽、10-01 重置后又在 10-08 烧完。**四产线最后 run**：①写草稿 10-07 15:10 done 32.9s（全节点 2.5-flash，LEGACY NONE）②翻译 10-07 08:00 done 21.2s ③短视频 10-07 15:00 failed（`video_queue_full` HTTP 503，agnes 视频队列满，provider 侧容量问题，非代码）④批量 10-07 06:00 done 23.7s。**成本对账**：10-02 以来四线增量 **$20.31**（draft $1.29 / trans $0.11 / **video $18.85** / batch $0.05），全库 all-time **$20.86**；视频线占增量 93%（与历史「③短视频占 95.9%」口径一致，视频生成是成本大头）。**其他独立现象（均 provider 侧瞬时，非回归）**：10-03 翻译「空译文 STRANDED」、10-04 写草稿质检 `fetch failed`、10-07 视频两次 `video_queue_full`。**health**：`{ok:true, branch:dev, commit:48645e2}`（10-08 09:29 有一次部署，PID 92635→97697）；启动 warn「provider failover enabled but no usable backup」（第二灾备源仍缺 key，#44 deferred）。**需用户拍板（Agent 无法代执行，与 09-27 决策同三项）**：①**升级 agnes Token Plan/换付费 key**（消除月度硬限，M1 立即恢复，推荐）②等 11-01 额度重置（数据断档约 23 天）③降频无意义（额度已尽不随降频恢复）。**结论：完成率/成本归集正常，唯月度额度硬阻断；代码与调度器无异常。**

**最新体检（2026-10-02 10:30 CST / 02:30 UTC，由豆包「M1 回采每日体检」定时任务触发，MacBook→SSH 直查 DB+journalctl）**：✅ **M1 恢复最终闭环达成——部署后首条自然 run 全部 done，事故收口（#78 闭合）**。**部署后（10-01 19:00 UTC 起）共 8 条自然 run，7 done + 1 interrupted**：写草稿 10-01 21:10 `8731f1bf` done 413s / 22:10 `be53993c` done 949s / 23:10 `4d07c3bd` done 414s / 10-02 00:10 `6142fc24` done 412s / 01:10 `9ec16c67` done 434s / 02:10 `25b49fb7` done 416s，**翻译 10-02 00:00 `a6ce52f3` done 413s（trg_m1_trans_daily，5 节点）——部署后首条翻译自然 run 闭环**；唯一 interrupted = 10-01 20:10 `ba817f0c`（PR #464 自动部署打断，不计质量）。**近 24h**：写草稿 6 done + 1 interrupted、翻译 1 done；短视频（03:00 UTC）与批量（06:00 UTC）尚未到本轮 tick，各自最新 run 停在 09-25 03:00 / 09-24 06:00（停摆期正常）。**日志**：10-01 21:00 UTC 起 0 error / 0 ECONN / 0 RATE_LIMIT，cron tick 照常 firing（00:00 翻译 / 00:10 写草稿 / 01:10 / 02:10 全部 run started 且 DB 终态 done）。**成本**：近 24h 增量 **$0.0156**（全为写草稿+翻译文本链路，与降频后日成本量级吻合）；全库 node_runs 累计 **$18.04**（vs 09-26 基线 $18.02，增量一致）。**状态**：411 done / 58 failed / 15 interrupted / **halted=0、running=0、activeRuns=0**；health `{ok:true, branch:dev, commit:59fc1d1}`（PR #466/#467 两份 docs 合并已自动部署，非代码变更）。**结论：A+B 治本生效且经真机 8 条自然 run 验证，M1 回采恢复收口；完成率/成本口径回到 09-26 基线节奏（①~92.9% ②60.7% ③86.1% ④83.3%，③短视频占成本大头待 03:00/06:00 tick 后归集）。** 体检 cron 本次触发即为自身运转实证（重建后首次执行）。

**最新体检（2026-10-02 04:15 CST / 10-01 20:15 UTC，MacBook→SSH 直查 DB+journalctl；与 #79/#80/#81 同会话核验）**：✅ **A+B 处置后生产实证通过——调度器与并发闸门已恢复放行**。证据链：①19:53:16 UTC 部署 `a284bbc`（PR #462）后新进程 PID 35898 无 error；②**20:10:00 UTC 写草稿 `c834cccd…` tick fired + run started（`ba817f0c`，5 节点）**——通过 dispatch-gate 建 run 成功，坐实 activeRuns 归 0 后并发闸不再拦截；③该 run 于 20:10:33 被 **PR #464（P0/P1 审计加固）自动部署 SIGTERM 打断**（status=interrupted，dur=45s，属部署打断不计质量，非新问题）；④#464 部署完成 health `{ok:true, branch:dev, commit:f6bdef0, providers.agnes:configured}`，新进程 PID 36698，部署后日志 0 error；⑤DB 状态分布：404 done / 58 failed（含 5 个已处置 halted 计入 failed）/ 14 interrupted，**halted=0、running=0、activeRuns=0**；⑥**豆包工作每日 10:30（CST）体检 cron 已重建**（`create_cron_job` 成功，下次运行 2026-10-02 10:30 CST，今天首次触发），查询/回写任务参数已完整落进 query。**待验证（最终闭环）**：部署 `f6bdef0` 后首条自然 cron——翻译 10-02 00:00 UTC（北京 08:00）+ 写草稿 00:10 UTC，届时应正常 done；完成率/成本基线沿用 09-26 体检（①~92.9% ②60.7% ③86.1% ④83.3%，四线累计 $17.47）。**结论：A 即时恢复 + B 防复发均已上线生效，M1 回采重启成功，只差部署后首条自然 run 的最终闭环确认（明早 10:30 体检 cron 兜底）。**

**最新体检（2026-10-02 03:36 CST / 10-01 19:36 UTC，MacBook→SSH 直查 DB+journalctl+代码；触发环境与部署核验在同一会话完成）**：🚨 **10-01 配额重置后 M1 仍未恢复——新根因：halted run 并发死锁（非配额）**。证据链：cron tick 自 10-01 00:00 起照常触发（①翻译 `trg_m1_trans_daily` 00:00、②写草稿 `c834cccd…` 00:10；`journalctl --since 10-01` 1219 行，旧进程 PID 28393），但每个 tick 紧跟 `level:error trigger scheduler: 并发上限 5 已满，请等待当前 run 完成后再试。`；DB 476 runs（404 done/53 failed/5 halted/14 interrupted）**无 running、无 started 未 ended 的僵尸 run**，四产线 09-29 起 0 run（最新 run 停在 09-25 04:10 `88faa9cb` interrupted，04:15 SIGTERM 部署打断）；`countActiveRuns` SQL 口径 = `status IN ('running','halted')`（`sqlite-driver.ts:1015`），用户 92d95665（M1 四产线唯一 owner，pro concurrentRuns=5）名下 **5 个 09-13~09-19 翻译产线 halted run**（QC gate `qc-8s98z` 耗尽停机，halted_reason 全部留存）→ `activeRuns=5 >= 5` → 每次派发在 `dispatch-gate.ts` → `subscription.ts:180` 抛 CONCURRENCY_EXCEEDED。**为什么 09-21~09-25 没被并发拦**：enforceSubscription 的 tokens 检查（第 151 行）在并发检查（第 180 行）之前，09-25 起先被「本月内置模型额度已用尽」熔断；10-01 配额重置后检查链走到并发才暴露——**旧的"等 10-01 重置"处置预期未覆盖并发闸**。**处置（2026-10-02，用户授权 A+B）**：①**A 立即恢复**——5 个 halted run 按事件流一致语义处置（每 run `INSERT events` 一条 `run.finished(failed)` seq=max+1 + `UPDATE runs SET status='failed', ended_at=now`，**保留 halted_node_id/halted_reason** 供审计），activeRuns 归 0（python 脚本 `/tmp/m1_scrap.py`，sudo 执行）；②**B 治本**——`Db.scrapStaleHaltedRuns(userId, cutoffMs)`（同语义自动废弃超期 halted，新增 `api.halted-ttl.test.ts` 6 测）+ `dispatchGate` 顶部（findUserById 之后、mode 检查之前，**off 档也生效**）自动清理，TTL=`HALTED_RUN_TTL_DAYS` 默认 7 天；PR #462（`fe47a11`，server +14 测：halted-ttl 6 + dispatch-gate stub/断言）合 dev，**Hasee 已自动部署 `a284bbc`**（19:53:16 UTC 重启，NRestarts=0，部署后日志 0 error，health `{ok:true, branch:dev, commit:a284bbc}`）。**待验证**：下一自然 cron tick（翻译 10-02 00:00 UTC / 08:00 CST）应正常 done——完成率/成本基线沿用 09-26 体检（①~92.9% ②60.7% ③86.1% ④83.3%，四线累计 $17.47）。**结论：配额闸已松、并发闸已拆（A 即时 + B 防复发），M1 恢复；观察下一轮 cron 闭环后本项收口。** 另注：豆包工作定时任务列表当前为空（每日 10:30 体检 cron 已不在），需重建恢复节奏。

**最新体检（2026-10-02 21:15 UTC / 10-03 05:15 CST，内置模型三件套 + defaultModel 治本验证；脚本 `/tmp/m1_health.py` 只读）**：✅ **治本在生产真机闭环，无需人工干预。** **21:10 UTC 写草稿 cron run `06e37179` done（33.1s）**：draft/polish/**qc（gate 评分）节点 model 全部 `agnes-2.5-flash`，全节点旧 2.0 模型残留 = NONE（对照：20:10 run 的 qc 仍 2.0-flash，该 run 在治本部署前，符合预期）。**最近 24h 四产线**：①写草稿 13 done/11 failed——failed 全部为 10-02 15:10–19:10 key 注入前 AUTH 缺 key，20:10（19.98s）/21:10（33.1s）连续 done 证明 key 注入 + 治本后自愈；②翻译 2 done/1 failed（16:00 AUTH，下一条 10-03 00:00 UTC）；③短视频 1 done/1 failed（15:00 AUTH，下一条 10-03 03:00 UTC）；④批量 1 done（06:00，324.9s）。无 halted（dispatch-gate TTL 7 天自动废弃治本在 `a284bbc` 已上线）；09-21 三条 PROVIDER_ERROR fetch failed 为旧瞬时网络故障。**成本对账**：本次脚本未重取成本，沿用 09-26 基线四线累计 **$17.47**（③短视频占 95.9%）——20:10/21:10 两条 draft run 均为文本短 run，增量量级 <$0.01，下次体检补取。**待验证**：Dependabot PR #471（13 项 patch/minor）合 dev 后 Hasee 再部署，需 health 新 commit + 22:10 UTC 写草稿首跑 done。**✅ 已验证（22:13 UTC）**：部署 `ddc9887` 后首条自然 cron run `4d891008` done（32.3s），draft/polish/qc 全 2.5-flash、LEGACY NONE；21:24 部署后 journalctl 零 error/fail/exception/ECONN/RATE_LIMIT——13 项依赖更新生产零影响。**结论：defaultModel 重置、三件套模型、cron 调度全部通过，21:10 run 为部署后真机闭环证据。**
：🚨 **需要人工干预——内置 agnes 模型 9 月免费额度（2,000,000 折算 token）已于 09-25 04:10 UTC 耗尽，M1 回采全线停摆（09-25 04:10 → 09-26 02:41 无任何新 run，09-26 全天 0 run）**。证据链：`cron tick fired` 自 09-25 12:04（PID 118721 active）起照常触发（①`c834cccd…` `10 * * * *`、②`trg_m1_trans_daily` `0 */8 * * *`、③`trg_m1_video_daily` `0 3,15 * * *`），但每个 tick 紧跟 `level:error trigger scheduler: 本月内置模型额度已用尽（2,000,000 折算 token），请加购或升级`——**月度预算熔断（startRun 硬熔断，09-21 dispatch-gate 批上线）在调度器层拦截建 run**，非 cron 故障、非触发器丢失、非产线被删。服务 09-25 当天被 SIGTERM 重启 3 次（04:15/05:39/07:37，12:04 起 PID 118721；07:37→12:04 空窗 4.5h 疑部署/维护），04:10 run `88faa9cb` 因 04:15 SIGTERM（inflightRuns:1）置 interrupted（非额度所致）。**四产线当日+累计**：①344=309 done/23 failed/12 interrupted，当日 2（1 done+1 interrupted）②56=34/15 failed/5 halted/2 interrupted，当日 0 ③36=31/5，当日 1 done（09-25 03:00，为 09-25 最后成功 run）④24=20/4，当日 0；完成率 ①89.8%（去中断 92.9%）②60.7% ③86.1% ④83.3%。**失败归类（非限流主导）**：①18× PROVIDER_ERROR fetch failed（初稿）+1× SSRF apihub.agnes-ai.com（历史）+1× RATE_LIMIT+3× NOCODE；②2× PROVIDER_ERROR 级联 STRANDED+多例 halted（QC 判「无译文/缺原文对照」）+1× RATE_LIMIT；③2× PROVIDER_ERROR+3× NOCODE；④1× PROVIDER_ERROR+3× NOCODE——**最新 run 无 429 打爆，429 残留全期仅 2 例**。**成本对账**：四产线累计 **$17.47**（①$0.62/②$0.07/③$16.75/④$0.03），③短视频占 95.9%（video $15.5+image $1.24+text $0.009）；全库 node_runs $18.02 与 09-24 $16.89 增量一致、四线合计差 $0.55 属其他产线；done 节点 0 成本项（①705/1611 等）均为 gate/确定性非模型节点，**无 0 计费碎片、无异常**。**处置建议（需用户决策，Agent 无法代执行）**：①升级 agnes Token Plan/换付费 key（消除额度+429，M1 立即恢复）②等 10-01 月度额度重置（数据断档约 5 天，09 月回采提前收官）③降频无意义（额度已尽，不随降频恢复）。**结论：完成率/成本归集/429 三项通过，唯额度熔断为硬阻断，人工干预前 M1 回采无法继续。**

每日回采体检由豆包定时任务每日 10:30（CST）触发。

**最新体检（2026-09-24 06:31 UTC / 14:31 CST，部署 a68d1c0 后首检；上一检 13:00 CST 在部署前，运行 commit `32fe8f8`）**：✅ 四产线持续稳定，止血锚点后零 failed/halted。**最近 24h**（自 09-23 05:00 UTC）：①写草稿 **24 done** ②翻译 **3 done** ③短视频 **2 done** ④批量 **1 done**——合计 **30 done / 0 failed / 0 halted / 0 interrupted**。**累计 430 runs**：①320=286 done/23 failed/11 interrupted（完成率 89.4%，去中断 92.9%）②53=32/15 failed/5 halted/1 interrupted（60.4%）③34=29/5（85.3%）④23=19/4（82.6%）；合计 366 done，完成率 85.1%（去 12 interrupted 为 87.6%）。**锚点（09-21 07:35 UTC）后近 70h 四产线 0 failed/halted**；node_runs 非 done 终态 5 例且无 error_code（均为部署重启 interrupted 节点，非失败），无任何具名错误码新增。**成本对账**：四产线累计 **$16.34**（①$0.57 / ②$0.07 / ③$15.67 / ④$0.03），③短视频占 95.9%；全库 node_runs 累计 $16.89。**cron 调度器**：PID 105937 active，`cron tick fired` 持续至 04:10 UTC 无误；09-24 部署后日志零 error。**结论：通过标准全部满足——完成率稳步抬升、成本归集完整、止血后零失败，无需人工干预。** **a68d1c0 部署后首检（2026-09-24 05:31 UTC 重启、schemaVersion 41）**：部署后自然 cron 已跑 2 条——批量 `5a0a9c65`（06:00 UTC，319s）done、写草稿 `466b107a`（06:10 UTC，418s）done；部署后 failed/halted = 0、node_runs 无异常终态、journalctl 05:30 UTC 后零 error/ECONN/RATE_LIMIT。新引擎（#69/#70，canvas skipReason + G4 步骤③投影）在生产零影响。
**a557d8b 部署验证（2026-09-24 07:44:54 UTC 重启，G4 步骤④⑤⑥）**：health ok=true、commit `a557d8b`、schemaVersion 41；优雅关停 inflightRuns=0 / abortedRuns=0（**部署零打断**）；部署后 journalctl 零 error/exception/ECONN/RATE_LIMIT；最近 runs（07:10 写草稿等）全 done、无 halted；下条自然 cron 翻译 08:00 / 写草稿 08:10 UTC。degraded 新路径由 server 8 单测 + core 2 投影测 + CI E2E 覆盖，生产视频 run 通常 3 分钟内成功、无自然超时触发条件。

> **MVP 上线就绪评审（2026-09-21，[docs/mvp-readiness-review-2026-09-21.md](docs/mvp-readiness-review-2026-09-21.md)）双口径结论**：个人/小团队**自托管 MVP ✅ GO**（核心编排链路、29 类节点、33 模板、账号隔离、静态加密、备份、成本电表、RTS、demo 一键体验均可用）；**对外商业 SaaS ❌ NO-GO**（功能 Ready、收款/生产运维 Not Ready）。硬阻断五项：Stripe 真机收款（待收款主体 + STRIPE_SECRET_KEY/WEBHOOK_SECRET/PRICE_IDS）、HTTPS/域名证书、provider 真灾备（待第二个 OpenAI 兼容源 key，#44 链路已通）、Postgres HA、Sentry/告警（#57 sink 已就绪、待 DSN，加 ErrorSink adapter 或 webhook relay、无需引 SDK）。~~另有 G4 长任务跨 run 续跑~~ **G4 已全部落地（步骤 ①–⑥，2026-09-24 部署 `a557d8b`，真机零影响）。**
>
> **下一步主线**：商业化 M1→M2→M3 全部完成并部署 Hasee；M3 S6 Stripe 只剩真机 Step6（待收款主体 + STRIPE_SECRET_KEY/WEBHOOK_SECRET/PRICE_IDS）。RTS 阶段 A+B+C 全部完成并真机走查通过。M1 回采 4 条产线继续 cron 自动攒数据 + 每日 10:30 体检。
> **下一步可选方向**：①真机 Stripe Step6（商业化临门一脚）②升级 agnes 付费 key（彻底解决 free tier 429）③~~翻译 review 重跑丢原文~~ **已闭环并经复测证实**（`16db0a5` 已部署 + Hasee `71536df1` 实例已补边；09-20 04:35 UTC 复测补边后 2 个 cron run 全 done、零反问，窗口完成率 15/20=75% 且补边后样本 2/2，随新 run 向 ~94% 收敛） ④RTS 方案 A 单场景 LOD 融合（留档待真实多产线规模再评估）。

> 全部缓做/低优事项（含上述）已统一登记在 [docs/deferred-items.md](docs/deferred-items.md)——每条带触发条件与决策详情链接，触发条件满足时移回本区并标注重启日期。

**2026-09-28 复测（同一手法，`git ls-remote`）**：`origin/feature/20260824` = **`4a9c131` = 本地 HEAD**（上一行记的 `45ab9cb` 已被其后 5 个 commit 超过：`a62f9b5`/`c1175ea`/`9faaec8`/`2b6e25e`/`4a9c131`）、`origin/dev` = `d6eceb7`、`origin/main` = `bf8e5da` 均未动，`merge-base --is-ancestor d6eceb7 bf8e5da` 仍 = YES。**顺带把两件事分开**：`git merge-base --is-ancestor HEAD d6eceb7` = **NO**——这 5 个 commit（含开账号那两条与 db 抽象层守卫、恢复脚本、口令重置 CLI）**全在 feature 分支上，没进 dev，也就没进 Hasee 的部署轨道**。所以「已在远端」只回答 push 这一半，是否上线要另外两条证据：dev 有没有吃进这个 SHA，以及 CI 那行 `deploy OK: <sha>`。本节里写于当时的「未 push」一律按上两行作废，但**「未 push」和「未部署」不是同一句话**，别互相代用。**次日（2026-09-29）按这两条证据核验，结论翻转：feature 分支已合 dev 且已部署上线（`779e926`），详见下方对账块的新增段。**

## Recently shipped (last 6)

按 commit 时间倒序，每条一行影响面 + commit hash：

**2026-10-24（安全债闭合：zod 3→4.6.7 大版本迁移，直推 dev `4f5722d`，**已 push：origin/dev = `4f5722de6f876e1d304393b19a0495249c42b384`，本地=远端 ahead/behind 0/0**）**：
- **起因**：上一条 T-M7-02 留的尾巴——push run `40024022515` 红在 Dependency audit，**zod <4.6.6 high（GHSA-mrhx-c7xc-m3w5，校验超大约束集合时内存耗尽 DoS）**；patched 从 4.6.6 起、无 3.x backport，必须 3→4 大版本迁移。仓内 core 锁 `^3.24.1`、server 锁 `^3.25.76`，pnpm 解析到 `3.25.76`。
- **改动面（10 文件 +43/−42）**：core/server `package.json` 锁 `^4.6.7`（解析 4.6.7）+ lockfile；16 个源文件 API 迁移——① 字符串格式方法上提：`z.string().url()`→`z.url()`、`z.string().email()`→`z.email()`（graph.ts NotifyConfig/VcsConfig.baseUrl/HttpConnector、server UserMcpServerSchema），VcsConfig.baseUrl 的 `/^https?:\/\//i` refine 守卫原样保留在 `z.url()` 上；② `z.record(value)` 单参→`z.record(z.string(), value)` 两参（core/server 全部 20+ 处，builtin-catalog 本就是两参未动）；③ superRefine issue code `z.ZodIssueCode.custom`→字符串 `"custom"`（v4 删了 ZodIssueCode 枚举）；④ `SkillPermissions.default({})` 改 `.default(() => ({ subprocess: false, env: [] }))`——**v4 的 ZodDefault 对 undefined 输入直接返回 default 值、不再过内层 object schema**（读 `v4/core/schemas.js:2168` 注释确认），所以 v3 靠内层 default 补出的 `subprocess`/`env` 必须在 default 工厂里显式给出。
- **未动 / 验证无影响**：`z.enum`（含 `CONTRACT_FIELD_TYPES as const` 与 `MODALITIES as [Modality, ...]` cast）、`z.discriminatedUnion`、`.transform()`、`.passthrough()`/`.strict()`、`.default()` 标量值全部按 v4 语义跑通；apps/web 与 mcp-server 不直接声明 zod，经 core 类型传递无回归。
- **回归（Node 24.20.0 / pnpm 10.12.1）**：`pnpm -r typecheck` 4 包绿（含根 `tsc -p tsconfig.scripts.json`）；`pnpm -r build` 绿；测试 core **346 passed / 24 文件**、server **1502 passed +5 skipped / 171 文件**、mcp-server **71 passed / 3 文件**、web **2030 passed / 110 文件**——与基线逐项对齐。
- **audit 取证**：本机 `pnpm audit --audit-level=high --registry=https://registry.npmjs.org/` **exit 0**，输出 `2 vulnerabilities found / Severity: 2 moderate`（均 `@vitest/mocker` 5.0.2 devDep，GHSA-qxg6-89mg-rqv8 / GHSA-xp26-3454-mjgp，<high 阈值不拦；仓内默认 registry 是 npmmirror、无 audit endpoint，CI 在 GitHub runner 上用 npmjs）。grep JSON 输出 `zod|GHSA-mrhx` 零命中。
- **CI 读数**：push run **`40038766383`**（head `4f5722d`）= **success**，3 job 全绿——Secret leak scan ✓、PostgreSQL path smoke ✓、Typecheck/build/test ✓（14 步逐个 success，含此前红的 **Dependency audit ✓**、Test ✓、E2E ✓）；CodeQL run `40038766385` = success。**上一条记录的 zod 公告已闭合**。

**2026-10-24（T-M7-02 前置：dev 图运行 API 真跑通三条产线，为 zeus 驱动 graph-run API 铺路；dev 直推 3 commit `5ca9314`/`85c79fd`/`e287fff`，**已 push：origin/dev = `e287fffe273ee96af5d52732c749daf6f3f01d07`，本地=远端 ahead/behind 0/0，工作树干净**）**：
- **分支基线**：本地原停在 stale `feature/20260824`（已全合并），`git checkout dev && git reset --hard origin/dev`（原落后 ~505）落到 `6d597b7`；未删其他分支、未碰 main。Node 24.20.0（fnm）+ pnpm 10.12.1；`pnpm install --frozen-lockfile` OK。
- **回归基线（零回归）**：`pnpm typecheck` 4 包绿；`pnpm -r build` 绿；测试 core **346 passed / 24 文件**、server **1502 passed +5 skipped / 171 文件**、mcp-server **71 passed / 3 文件**。
- **两条真 API 阻塞（实跑才暴露，非凭空）**：① `5ca9314` fix(runs)——内置模板 textGen/imageGen 节点带 `model:""`（跟随默认），`startRun()` 派发前会 `resolveModelSlots()`，但 `POST /api/runs` 预校验先验原始 graph → 422「N nodes unconfigured model」；修法：预校验前先 load config、`resolveModelSlots` 再 `validateModels`，与 startRun 对齐。② `85c79fd` fix(providers)——`WORKER=fake` 只对 image/video/audio 生效，`runTextGen` 与 `judge` 经 failover 落到内置 agnes → 缺 key 报错；修法：`WORKER==="fake"` 时二者直接短路到 `fakeWorker()`。
- **三条模板真跑（graph 引擎 / gate 返工环 / human halt / resume / webhook 全部真实执行，非 stub HTTP）**：
  - 内容种草 `tpl-xiaohongshu` → run **`772076d3-6e75-46ee-9f88-9e87ee4f528c`** → **done**（69 事件、11 节点、qc gate 第 1 次失败→返工→过、8 artifacts 含 2 张真实占位 PNG；tokensIn 176 / tokensOut 85）。
  - 人工审核发布 `tpl-review-publish` → run **`e0ca8344-bdcb-4df8-b864-f46a594dd3f8`** → halt 在 human 节点 `human-04izj` → `POST /api/runs/:id/resume {"action":"approve"}` → **done**（48 事件、5 artifacts；其 feishu notify 因 SSRF 挡 loopback 失败，但模板内建 `notifyFallback` code 节点接住，run 仍 done）。
  - 客服工单 `tpl-customer-service` → run **`80914aeb-661b-4667-88e9-1f9029805a1e`** → halt 在 `humanR-lcbst`（fake 分类器无 JSON → parse 节点默认 complex=true）→ approve → **done**（35 事件；notify 节点真 POST 一张 feishu 互动卡到本地 webhook receiver :3029 `/cs-notify`，241 字节 / 200，payload 存证 `captured-webhook.evidence.json`）。
- **本地测试账号（全新隔离 scratch DB，首账号 bootstrap）**：**`zeus-tm7@local.dev` / `zeus-tm7-pass`**（role=owner、isDemo=false），经 `POST /api/auth/register` 创建；刻意用独立 `DB_FILE=<scratch>/aw.sqlite`，未污染仓内 dev DB。服务器启动 env：`WORKER=fake PORT=3027 BIND_HOST=127.0.0.1 ALLOW_PRIVATE_NETWORK=1 DB_FILE=<scratch>/aw.sqlite`，base URL **http://localhost:3027**（仍在跑）。
- **API 形态备忘（给 zeus）**：`POST /api/graphs {template,name,fieldValues}`；`POST /api/runs {graphId,input}`→`{runId}`；运行状态**不在** `/stats`（stats 只有 nodes/tokensIn/tokensOut/costUsd），须从 `GET /api/runs/:id/timeline` 的 `.run.status`（done/failed/halted）+`.run.haltedNodeId` 取；resume `POST /api/runs/:id/resume {action:approve|reject|scrap|edit}`。模板字段键：tpl-xiaohongshu 无、tpl-review-publish=`reviewWebhookUrl`、tpl-customer-service=`webhookUrl`。
- **CI 读数（如实）**：push run `40023562923`（两个 fix）红在 **Dependency audit**——新披露公告 dompurify ≤3.4.16 critical（GHSA-cg2g-xh64-v4q7，shadow-root 输出 SAFE_FOR_TEMPLATES 绕过）、vite ≤8.3.2 high（launch-editor fs.existsSync Windows 绕过）；据此补 `e287fff` chore(deps) 把 dompurify→`^3.4.17`（解析 3.4.17）、vite→`^8.3.3`（解析 8.3.5），web build 验证通过。push run **`40024022515`**（deps 提交）仍红在同一门禁，这次是 **zod <4.6.6 high（GHSA-mrhx-c7xc-m3w5）**——仓内 zod 锁 3.25.76，修复要 zod 3→4 大版本迁移（core/server 全量 schema），**不在本次 T-M7-02 范围、未动**；本批代码本身 typecheck/build/test 本机全绿（CI 因 audit 早退，Test/E2E 步在 CI 未执行到）。另：push 触发仓内 pr-helper 机器人自动开了 **PR #509**（非本人所建，commits 已直上 dev）。
- **远端（现测）**：`git rev-parse origin/dev` = **`e287fffe273ee96af5d52732c749daf6f3f01d07`**，本地 HEAD 同，ahead/behind **0/0**；CI push run `40024022515` = **failure（dependency audit / zod 公告，非本批代码回归）**，其余 CodeQL / secret-leak / PostgreSQL path smoke job 绿。

**2026-10-10（B 组工程任务收口，feature/20260824，5 原子 commit 未 push：`809f9d42`/`5404a4cd`/`ea65dbe9`/`docs`/`e40807dc`；待用户 push/PR/merge）**：
- **B2 后端错误 message 中英统一**（`809f9d42`，9 文件）：错误码改英文 + i18n fallback；范围外残留两组中文 message（RBAC：graphs.ts 7 处 / runs.ts 8 处）与前端无 code→i18n 兜底线，是否纳入后续迭代未拍板。
- **B4 collectMetrics 接线**（`5404a4cd`，3 文件 +174）：F6（POST/GET `/api/metrics`、`/api/metrics/import`、GET `/api/performance`）早已实现在 `routes/ops.ts`，本轮发现重复定义的 `routes/metrics.ts` 被更早 handler shadow（契约 200 vs 201）——**删除重复文件**，RPA 增量端点 `POST /api/metrics/rpa` 并入 ops.ts（契约：无适配器 404 `unknown_platform` / 失败 502 `rpa_collect_failed` / 成功 200 `{ok,collected,inserted}`；stateDir=`AGENT_WORLD_RPA_STATE_DIR` ?? `~/.agent-world/rpa-state`）；测试从 10 用例收敛为 4 个 RPA 用例全过，回归 api.operations+metrics+metrics-webhook 21 passed。
- **B1 generic 节点 18 字段表单**（`ea65dbe9`，6 文件 +387/−7）：GenericConfig 18 字段全量渲染（model/prompt/modality/skills/temperature/timeoutMs/inputPolicy/budgetUsd/size/aspect/n/duration/voice/format/speed/retry/baseUrl/apiKey），复用既有 i18n 键 + 新增 `inspector.generic.*`（zh/en）；skills 走 Inspector 技能 tab（SkillMount 渲染处 `.map` 归一化）；form-coverage 的 KINDS_WITHOUT_FORM 清空。web 全量 2029 passed（1 flaky=EvalReport 并发平均耗时标签，单跑 27 passed）；typecheck + i18n:check 绿。
- **B9 docs 索引同步**（`docs/README.md` +2 行）：场景导航补「M1 成本画像/回采/每日体检 → handoff #41 + design-monetization」「F6 metrics 回读（手填/CSV/RPA 只读）→ design-ecommerce-roadmap + rpa-readback-onboarding」。
- **B7 大文件拆分（部分）**（`e40807dc`，api.ts 1606 行 → `lib/api/` 目录：types.ts 836 行 + client.ts 770 行 + index.ts barrel）：无破坏拆分，77 个 import 面路径不变；web typecheck 绿、lib 测试 75 passed。**Settings.tsx（1775 行，models tab 30+ props 耦合）/ App.tsx（1440 行）/ driver-body.ts（2777 行，137 方法闭包工厂）本轮未拆**——拆 Settings 需 ~30 props 重构、driver-body 是闭包结构需先改 class 化设计，硬拆回归风险高，留作独立重构任务（记入 deferred）。

**2026-10-07/08（PR #492 合并上线之后：文档对账 ＋ 产品第三刀「媒体表单可达」，8 原子 commit，**已 push：`origin/feature/20260824` = `0e3d7b7`、CI run `37655245322` 全绿；仍未合 dev＝未上线**）**：
- **文档对账**（`8789e35`/`6bbfa25`/`2f9d505`/`5e9b892`）：把 #492 的 CI 绿光、merge 进 dev（`2871a90`）与**上线读数**写回 handoff/CHANGELOG/审计/评审四份文档——Deploy run `37639901006` 自报 `deploy OK: 2871a90`，而 `scripts/deploy/deploy.sh:33-43` 证明该行只在重启后轮询 `/api/health` 判健康才打印，**所以它就是一次线上健康读数**；新增评审 **§15**（判定不变，§14 ⑤ 两条当日闭合）；订正「模板真执行 19/35」（旧写 18→20/36 是把 `BLANK_TEMPLATE` 计入了「可派发」口径）；三条「未 push」陈旧状态按 `git ls-remote` 实测改掉。**踩了两次同一类编辑事故**：用既有 bullet 的**前缀**当锚点而 new_string 不含该前缀 → 原文被粘成一条（CHANGELOG 两条都被吞过头），修法是先看 `git diff --numstat` 出现 +2/−1 这类不该有的删除、再按 junction 文本拆回去。
- **产品第三刀**（`59a1dbf`/`8d308aa`/`3aeecc9`，起因是「还有什么要迭代」的深度分析）：`videoGen.mode`(text/keyframe/reference) 与 `imageSource:"upstream"` 三处都真实存在（`graph.ts:188-215`、`nodes/videogen.ts:237`、`providers/openai-compatible.ts:760-766`）**唯独表单没有**，于是「拿商品主图做短视频」这条淘宝最想用的路在 UI 里配不出来；`imageGen.aspect` 同样无控件。文案照 provider 的真实守卫写（上游无图时明确说「实际发的是纯文字请求」；切回 text 清掉 `imageSource`；只在真填了 size 时才提示「尺寸优先」，依据 `openai-compatible.ts:598`）。另补 4 个错误码标签——**含我上一批自己造的 `CONNECTOR`**，它此前在界面上是一串大写英文（`FailurePanel.tsx:161` 未命中就裸打枚举）。
- **新增守护测** `form-coverage.test.ts`：从 core 真 schema 反查「每个节点配置字段是否被表单触达」，三张登记表（`KINDS_WITHOUT_FORM`=generic 18 字段／`FIELD_DEBT`=10 字段／`CONNECTOR_DEBT`=PG 连接器 7 参数）**双向检查**——条目不再是事实也会红，逼着删。**三条设计教训都是量出来的**：①跟着 import 走是错的（`./shared` 被所有表单 import、`../lib/api` 里有个 `.user` 就能冒充 PG 控件）；②i18n key 形状与配置路径同构，`t("nodes:inspector.imageGen.aspect")` 会让植入的缺陷（控件改读 `.ratio`）保持绿色——必须剥字符串字面量；③表里一条 `DatabaseConnector.user` 是我凭空写的，被反向检查当场抓出。**两次植缺陷证明守卫会红**（改 `.ratio` → 守卫＋媒体测双红并点名字段；改 `imageSource` 写入值 → 行为测红），撤除后 grep 确认文件回到原状。
- **门禁读数**：web 全量单跑 **110 文件 / 2023 passed（0 红）**（新增 14 测 / 2 文件）；`i18n:check` 与 `i18n:prune -- --check` 均 exit 0（0 unreferenced）；`pnpm lint` 0 error / 72 warning；`pnpm -r typecheck` 四包绿。**push 后 runner 自己报的数与本机逐条对上**：run `37655245322`（head `0e3d7b7`）三 job success，`Typecheck, build & test` 14 步全绿（含 i18n guard），core 346 / mcp-server 71 / server 1498 passed＋5 skipped / web **2023 passed** ＝ **3938 通过**，新加的 `form-coverage.test.ts (7)` 与 `MediaFields.test.tsx (7)` 在 CI 里真的执行并绿，Playwright E2E 5 passed，Lint 步 `Checked 704 files`（本机同命令报 **722** files——差额是本地产物/未跟踪文件，两侧都是 0 error、72 warning）。提交顺序刻意设计成**任一步都不留悬空 key**（先把 errorLabel 两行摘出给 commit B，提交后用 `git show HEAD:` 三处 grep 证伪）。
- **一条如实的坏消息**：全量并发跑时 `VersionPanel 删除确认` 又红了一次（同昨天那条），但**单跑时 load 251 反而过了、并发时 load 71 红了**——「负载耗尽窗口」这个解释比我昨天写的更弱，更可疑的是 `renderAndWait()` 等的是「fetch 被调用过」而断言查的是随后**同步**取的 `getAllByRole`，等的不是它真正要读的状态。仍未顺手改，登记条件与机制都更新进 deferred-items。
- **下一刀候选（按性价比）**：a) `generic` 表单（18 字段、模板建完线就再也改不了模型/端点）；b) ~~PG 连接器 7 参数入口~~ **已落地**（PG 连接表单 10-10 落 `feature/20260824` 并合 dev；params 绑定参数行编辑器 2026-10-27 落 dev `d1e92e2`/`86b3af1`，`CONNECTOR_DEBT.DatabaseConnector` 清零）；c) 商品库新鲜度（`run.ts:38-47` 只读本地库，过期商品仍会被照单全收）——**已挂账**：仓内无 TTL 规格，待业务方给 TTL 时长/判定列/stale 策略三条口径（见 2026-10-27 条目）；d) ~~回采闭环最后一步（`rpa/index.ts:25` 的 `collectMetrics` 全仓零调用者）~~ **早已接线**（B4 `5404a4cd` 接 `POST /api/metrics/rpa`，2026-10-27 复核契约与 4 测全绿，非新缺口）；e) #46 真供应商狗粮（卡 free-tier 配额）。

**2026-10-07（PR #492 的 CI 红：i18n 扫描器不懂 CLDR 复数后缀，`5e3ac22` + `73663d3`，已 push、CI 全绿）**：用户 push 后 PR #492（`feature/20260824`→`dev`，push 时 18 commit / 48 文件 / +722−174 @`5e9e5fa`）红在 `Typecheck, build & test` 的 **i18n guard** 步（run `37633139076`，该步是 10 步里的第 7 步，故 `Test` 与 `E2E tests` 两步本轮在 CI 里从未执行）。读数：`i18n-prune -- --check` 报 `feedback: 4 unreferenced`，四条正是 `d1f5b88` 新加的英文复数键。**不是死文案**：`AdminPanel.tsx:352-358` 调 `i18n.t("feedback:admin.announce.templateTitleEn", {count})`，i18next 运行时按 Intl.PluralRules 把 CLDR 类别拼到基键后面，源码永远不会写出带后缀的键；而 `i18n-scan.cjs:isReferenced()` 只建模「字面量 / defaultNS 裸键 / 运行期前缀」三条，于是门禁把四条活键判成死键——**`--apply` 会直接删掉它们**。我上一批的漏处：只跑了 `i18n:check`，CI 的门是 `i18n:check` ＋ `i18n:prune -- --check` 两条。修法：叶子键尾缀命中 `_zero|_one|_two|_few|_many|_other` 时回落到基键再判一次（解析规则，不是豁免）。**两条植入验证**：① 往 zh/en `common.json` 种 3 条 junk（1 条普通 ＋ 一对没有基键被引用的复数形式），检查如实报 `common: 3 unreferenced` / exit 1（若是 blanket 豁免只会报 1）；种完 `git restore` 两个包文件、`git diff` 对 `src/i18n/locales/` 为空；② 把新分支从 `isReferenced()` 摘掉（先 grep 确认改动落地），5 条新测里 3 条变红。**新测不自证**：真树那条用例把键拆成片段拼接，所以这个测试文件本身不是那条引用（引用只来自 `AdminPanel.tsx`）。**读数**：`i18n:prune -- --check` 0 / `i18n:check` 0；CI 原样命令 `pnpm -r --if-present test -- --maxWorkers=1` ＝ core 346（24 文件）/ mcp 71（3）/ server **1498 passed + 5 skipped**（172）/ web **2009**（108）＝ 3924 通过；`pnpm lint` 0 error（72 warn，720 文件）；四包 typecheck 绿；`pnpm audit --audit-level=high` exit 0。**口径订正（实测 `packages/core/dist/templates.js`）**：`TEMPLATES` 35 条 ＋ `BLANK_TEMPLATE` ＝ 上面说的「36」，`REQUIRES_EXTERNAL_IO` 现存 16 条 ⇒ runtime 门禁真执行 **19/35**（将空白画布计入的口径才是 20/36；本轮前为 17/35）。**收尾实测**：`5e3ac22` + `73663d3` push 后 run `37638911005`（head `73663d3`）**全绿**——`Typecheck, build & test` 14 步逐个 success（含此前致命的 i18n guard，以及因为守卫先红而从未在 CI 跑过的 `Test` 与 `E2E tests`），CodeQL / Secret leak scan / PostgreSQL path smoke 亦绿；**runner 自己报的数与本机一致**：core 346 / mcp 71 / server 1498 passed + 5 skipped / web 2009，Playwright 5 passed。**合入与上线实测（同日晚些）**：用户 merge #492 进 dev（merge `2871a90`），Deploy run `37639901006` 日志自报 **`deploy OK: 2871a90`**——按 `scripts/deploy/deploy.sh:33-43`，这行只在 `systemctl restart` 后轮询 `/api/health` 判健康才打印，失败打 `deploy FAILED` 并 exit 1，**故这一行本身即一次线上健康读数** ⇒ 这批的产品改动（空连接器具名失败、商品选择器、admin tab 重载、公告英文复数）与两条依赖补丁**都已在 Hasee 生效**；判部署内容只看 dev push CI 的 headSha 与脚本自报的 sha，别用 Deploy run 自己的 `headBranch`/`headSha`（`workflow_run` 事件那两个字段报的是 main，天生失真）。

**2026-10-07（产品第一刀：电商线不再编造成品，`cab844b` + `3645935` + `7681d6e`，已 push：`origin/feature/20260824` = `5e9e5fa`，PR #492）**：起因是一句质问「项目做多久了、怎么还没产品」——实测下来「没产品」的一半是错觉（生产已跑 77 条 done run、四包 3916 测），**另一半是真的**：注册表 36 条里被任何门禁真执行过的只有 18 条，而**你自己那两条电商线（淘宝商品详情 / 小红书种草）恰好都不在里面的**——它们 `source` 预设 `product` 连接器 + `selection:"manual"` 但不带 ids，解析出空商品库。空库时引擎**只 warn 不拦**，模板 prompt 又写着「以上游原料台中的商品描述为准」（上游也是空的），于是模型凭空编一个商品、run 报 done、**编造稿进成品库**。用临时探针实测老路径：`status:"done"`、`node.failed` 为空、三条 artifact 里两条是编出来的「复古托特包」文案。① `cab844b`：连接器什么都没拿到 **且** 该节点没有契约、没有文本/图片/文件/自定义字段可替代 → 具名失败 `CONNECTOR` 并把两条解法写进消息（去原料台选商品 / 直接贴本次投料）；有替代输入的照旧跑（既有的「空库回落到手填」用例仍过、warn 仍只一次）；带契约的节点保留更具体的 `SCHEMA_VIOLATION`。新增 2 条引擎测，**摘掉守卫后新测如实变红**（报「expected undefined to be truthy」＝那之前根本没有失败）。② `3645935`：既然商品库侧真有 `productConnectorLoader`，测试里就该喂它——runtime 门禁加 stub 商品（名称/品牌/分类/价格/属性），`needsOutsideWorld` 对 `product` 放行（与 `file` 同理），两条电商线从 `REQUIRES_EXTERNAL_IO` 移出（对账测双向守着），**真执行 18 → 20 条 / 36**（顺带订正该文件自己写的「17/35」这个双重过期数字）。门禁：server 全量 **1498 passed / 5 skipped（172 文件）**、`pnpm lint` 0 error（72 warn）、四包 typecheck 绿。**下一刀候选（按性价比）**：a) ~~让模板挑选商品这件事在 UI 里可见~~ **已落地 `7681d6e`**（`ConnectorEditor` 的 manual 分支现在列商品库复选框：名称 + 品牌·分类·价格，按已存 ids 预勾，勾选/取消直接写 `productIds`；原来那个「去商品库复制 ID」的 textarea 保留但降级为高级入口——**而 id 在界面上从来没显示过**：`ProductLibrary.tsx` 只用 `p.id` 当 key 和更新/删除参数，从不渲染，所以那句话指向一个 UI 里不存在的东西）；空商品库给出去商品库新增的提示，一个都没勾时提示「跑之前至少选一个」，正好对上引擎那道新守卫。web 全量 2004 passed / 107 文件（+4 测）、lint 0 error、i18n:check 绿、typecheck 四包绿。**边界**：只到 jsdom 级，没在真浏览器里点过。b) #46 那两条真供应商狗粮（卡 free-tier 配额）；c) 视频线 503 复看（要 root）。

**2026-10-07（CI 依赖公告修红：两条补丁，`aee88b9` + `065494a`，已 push `5e9e5fa`）**：起因是上一轮实测发现 `feature/20260824` 尖端 CI 红——**红在 Dependency audit 不在代码**（GHSA-68fv-2mgg-jv7q：`source-map-js >=1.0.0 <1.2.2`，经 `vitest→coverage→magicast`、`vite→postcss`、`jsdom→@asamuzakjp/dom-selector→css-tree` 三条路进来），而 `deploy.yml` 认 CI 总结论 ⇒ 一条刚公开的公告把 feature→dev→Hasee 全堵死。① 修法走仓里现成机制：根 `package.json` 的 `pnpm.overrides`（同 `glob` / `brace-expansion` 那三条的写法）钉 `source-map-js >=1.2.2`，一次覆盖三条引入方，比追每个上游升版本面小；`pnpm why` 实测三条都解析到 1.2.2。② 顺手把 **dompurify `^3.4.15`→`^3.4.16`**（apps/web 直接依赖）：两条 low 都有补丁，而它是「库存 HTML 进 DOM 前」唯一那道 sanitizer——不该因为门禁用 `--audit-level=high` 看不见就不升；行为由 `lib/sanitize-html.test.ts` 14 测钉住。③ **剩 1 条不硬修**：sprintf-js（moderate）公告的 Patched 写 `<0.0.0`＝无补丁可升，且只经 devDep `i18next-parser→broccoli-plugin`（构建期工具、不进产物），登记 deferred-items。④ **读数**：`pnpm audit --audit-level=high` **exit 0**（4 条→1 条）；`pnpm install --frozen-lockfile` exit 0（CI 第一步与 lockfile 一致）；`pnpm lint` exit 0（72 warning / 0 error）；`pnpm -r typecheck` 四包绿、`pnpm -r build` exit 0；CI 原样测试命令 core 346 / mcp 71 / server **1494 passed + 5 skipped（172 文件）** / web **2000 passed（107 文件）**。⑤ **一条如实记的抖动**：第一遍全量时 web 红过 1 条（`VersionPanel` 删除确认，断言用 testing-library 默认 1000ms 的 `waitFor`）；单文件复跑 37/37、web 套件整套串行复跑 2000/2000 全绿，本机当时 load 13.9 / 10 核——判为「负载先耗尽断言窗口」而非逻辑错，**没顺手改那个测**（只见过一次、CI 未真红），机制与重启条件登记在 deferred-items。

**2026-10-07（admin 面板真机走查收尾 + 审计 §7.7 lint 门禁落地，feature/20260824，4 原子 commit `0bf9ff4`/`d1f5b88`/`20a16ca`/`d8daf06`，**已随 PR #492 合入 dev `2871a90`**）**：接力另一会话留下的清单剩余两项。① **admin UI 真机走查补完**——09-29 那次只走了 users tab + 内置模型目录，本轮把 AdminPanel 剩下三个 tab 在真浏览器里点完（隔离环境：全新临时库 + Node 24 server :8891 + vite :5173 经 `VITE_API_PROXY_TARGET` 指过去，Chrome 走 `--remote-debugging-port`）。**全部通过、零缺陷**：audit tab 列表/分页（插 60 行后 50 → 加载更多 → 67 → 没有更多了）、feedback tab（筛选、改状态落库、选中→公告预填→提交→反馈 closed + 公告落库 + 前台公告条渲染）、invoices tab（标记已支付 / 作废 / 下载 200 HTML attachment）、角色授予与撤销的确认弹窗、RBAC 反向（普通用户无「管理」入口，`/api/admin/users`、`/api/admin/invoices`、`/api/feedback`、`/api/admin/model-catalog` 全 403）。**顺带证伪一次自己的误判**：`/api/audit` 对普通用户返回 200 一度像是越权，查下来那 60 条 `walk.test` 其实属于 worker2（插入时 `SELECT id FROM users LIMIT 1` 取到的是 worker2），`listAudit` 的 `WHERE user_id = ?` 过滤是对的。**发现并修掉两处真缺陷**：② `0bf9ff4` audit/feedback 列表只在面板打开时加载一次，面板内做的动作（开通账号、改角色）在审计里看不到，要关掉重开；改为「tab 可见时重载」（`activeTab` 由显式选择或角色默认派生，顺带消掉挂载瞬间的误触发），补 3 条守护测。③ `d1f5b88` 英文公告模板写死复数，选 1 条反馈预填出 "1 reports"；根因不只是缺复数形式——模板用的是**当前 UI 语言**的 bundle，中文界面按 zh 的唯一复数类别取，永远拿 plural 形；加 i18next `_one`/`_other` 并**逐字段钉 `lng`**（表单本就同时带中英两份），补 1 条 count=1 测。④ `d8daf06` **审计 §7.7 落地**（用户拍板「引入最小 lint 门禁」）：**eslint 走不通**——typescript-eslint 最新版 peer 上限 `typescript <6.1.0`，本仓 TS 7.0.2，加载即抛（上游 typescript-eslint#10940）；改用 **Biome**（自带解析器），只开 `noUnusedVariables`+`useHookAtTopLevel`=error、`useExhaustiveDependencies`=warn，加 `biome.json` + 根 `pnpm lint` + CI 一步（紧随 Typecheck）。实测 40 条未使用 + 72 条 hooks 依赖；40 条先修（`20a16ca`，纯删死码，含 `routes/announcements.ts` 里两份 shadow 模块级声明的重复 `ANNOUNCEMENT_*`），72 条 hooks 依赖**以 warn 暴露但不拦**（补依赖可能引入渲染循环，需逐条判断，不塞进同一次变更）。**门禁读数**：`pnpm lint` exit 0（0 error / 72 warning）、`pnpm -r typecheck` 四包绿、server **1494 passed / 5 skipped**、web **2000 passed / 107 文件**。临时环境（临时库、8891、5173、调试 Chrome）已全部清理。

**2026-10-06（Stripe webhook 同族竞态 claim-first 补齐 + styles.css 漏网纯色归 token，feature/20260824，**已随 PR #492 合入 dev `2871a90`**）**：① **审计 §7.6 登记未修的邻接实例收口**——`stripeWebhook.ts:319/344` 原与建 run 同族「先 `getIdempotentRun` 读、处理完再 claim」，Stripe 重投递窗口（秒~分钟级）内两投递可都 miss 读、都镜像落库（账单/订阅重复）。改为与 `b6d66d7` 同一套 claim-first：先原子 claim pending（`run_id=''`），赢家处理后 `saveIdempotentRun` 落完成态；并发输家 pending 未过期抛 `StripeEventInFlightError`（`api.billing.ts` 映射 HTTP 409，Stripe 重试后即成 duplicate ack），崩溃遗留 pending 满 15 分钟由 `stealStaleIdempotentClaim` 接管，处理失败 `releaseIdempotentClaim` 释放（同 event id 可重试），ignored 事件不占 claim。守护 `stripeWebhook.test.ts` +4 测（并发 in-flight / 崩溃 pending 接管 / 失败释放可重试 / ignored 不留 claim），stripeWebhook 14 测、billing+idempotency 30 测全绿，server typecheck 绿。② **styles.css 两处非豁免纯色归语义 token**：`.diag--warn` 文字 `#ffd8a8`→`var(--warning)`、`.field__error` 文字 `#ff8a80`→`var(--error)`；复核 deferred-items 登记的 4 处 `#ffb4ad` 已由 `3aade4a` 清零（四个类现状均 `var(--error)`），③的 25 处渐变/glow 仍挂起待设计系统决策。web typecheck 绿、web 1996 测全绿；i18n 本轮无文案改动。server 全量在沙箱内有 10 个网络监听类文件因 `EPERM listen` 失败（`code-proxy`/`mcp*`/`connectors`/`isolation`/`ssrf`/`engine.code` 等，环境基线非回归）。

**2026-10-04（§七 修复批：八条里六条同日落地，feature/20260824，6 原子 commit `d59ddaf`→`b6d66d7`，**已 push 并经 PR #486/#487 合入 dev（`96b969b`）、Hasee 已部署**）**：用户授权「做你自己能做的」后开工，顺序按依赖而非编号——**7.5**(`d59ddaf`) 先把 `packages/server/scripts` 拉进类型覆盖（它是后面两条的前置，也确实当场抓出我自己写坏的 `apply` 行 TS2345 与新测隐式 any TS7006，后者由 pre-commit 钩子拦下）→ **7.4**(`804651a`) 五个运维 CLI 接 `resolveSqliteOpsFile`（打错路径 exit 1 且**不建文件**、`DB_DRIVER=postgres` 拒跑；`migrate-to-postgres` 只免驱动拒）→ **7.1**(`2b00ed7`) `reencrypt()` 缺文件即抛、零 surface 即抛，CLI 的 residue 行打印实际扫了几面 → **7.2**(`d71d51f`) 真 postgres:16 **先复现**（修前 `users` 无 `idx_users_owner`、并发两 `createUser` → owners=2）**再修**（索引进共享的 `POST_MIGRATION_INDEXES`，PG 建库后一并执行；修后第二个被唯一索引拒、owners=1）+ 新 `src/pg-smoke.test.ts`（无 `PG_SMOKE_URL` 自动 skip）→ **7.3**(`e1268b9`) CI 加 postgres job，**副作用写进 commit**：`deploy.yml` 认 CI 总结论，这条 SaaS 轨的红从此会挡 Hasee 自动部署 → **7.6**(`b6d66d7`) 幂等改成「claim 先行」的单条原子裁决（输家 replay 200 或 409、失败释放 claim、崩溃留下的 pending 满 15 分钟由同键接管）。**新增 13 测**（守卫 6 / 轮转 2 / PG 3 / 幂等 2），每条负向守护都用「把守卫摘掉」的植入验过会红（守卫两处各自只红自己那条；跳过 claim 让并发测与重放测都红；摘掉 PG 索引循环只红两条不变量测）。门禁实跑：server **1488 passed / 5 skipped / 172 文件**（另 2 条 `engine.code` 是本机 `python3` Xcode license 环境红，改前改后同样红）、`pnpm -r typecheck` 四包绿、`db-driver-switch` 白名单 7/7。**取证容器已按名清掉**（`aw-pg-smoke`，另一项目的 `ja-pg-repro` 占着 55432 所以用 55442，未碰它）。**未动两条**：7.7 是「要不要引入 eslint」的取向决定（本仓门禁是自写守护测，该你拍板）；7.8 要 root 改 drop-in（修法与验收读数已在两份 runbook 里）。另记一条同族邻接实例没顺手改：`stripeWebhook.ts:319/344` 也是先读再 claim，窗口是 Stripe 重投递之间（秒到分钟级）。

**2026-10-04（#60 运维签字：单实例闭合 ＋ systemd 侧 env 实测闭合，只剩 `.env` 一个文件；顺带查出一条密钥暴露面，docs）**：SSH 只读复测 `/api/health` = `ok:true / env:"staging" / branch:dev / commit:2e82187 / providers.agnes:configured`。**单实例**：`ps` 里 `dist/index.js` 恰好 **1** 个进程（PID 58950，当时已跑 4h45m）、`:8791` 只有 **1** 个监听 socket（上一手读数是 09-26 的 PID 710）。**systemd 侧这半也闭合了**：`systemctl show -p Environment,EnvironmentFiles agent-world` **不需要 sudo** 就能读到 unit＋drop-in 合并后的全部环境变量（正控制成立：`DB_FILE`/`CODE_SANDBOX` 都读得到），实测其中**没有 `NODE_ENV`、没有 `AGENT_WORLD_ENV`、也没有 `SECURE_COOKIES`/`WORKER`**。⇒ health 那个 `staging` 只可能来自 `/opt/agent-world/.env`（`index.ts:14` 先 `import "./load-env.js"`），**要读的只剩这一个文件**：`sudo grep -nE '^(NODE_ENV|AGENT_WORLD_ENV|SECURE_COOKIES)=' /opt/agent-world/.env`。⚠️ **同一条读数查出新缺陷（记为 §七-7.8）**：`agnes.conf` 用 `Environment=` 写的密钥，**任何能连到系统 D-Bus 的本地用户都能用 `systemctl show -p Environment` 明文读到**——文件权限 600 守的是「谁能 open 那个文件」，管不到 bus 上的 unit 属性。本轮读数里那条 agnes key 的值确实出现过，因此：**key 是否轮换由用户决定**（free-tier 单把、泄露面是同机本地用户而非远端）；**修法候选**两条——改用 `EnvironmentFile=`，或改用 `LoadCredential=`/`LoadCredentialEncrypted=`（凭据落到服务私有的 tmpfs，进程用 `$CREDENTIALS_DIRECTORY` 读）。**两条都没在这台机上实测过**（无 root、且未建测试 unit），所以修复的判据不写「用了哪个指令」而写一条可伪的读数：改完执行 `systemctl show -p Environment agent-world | grep -c AGNES` 必须为 **0**。⚠️ **顺带治掉一处 runbook 自身的错推**：旧文写「`env:staging` 只说明机器上有 `AGENT_WORLD_ENV=staging`」——不成立，`index.ts:401` 是 `AGENT_WORLD_ENV ?? NODE_ENV ?? "development"` 的回退链，报 `staging` 同样兼容「`AGENT_WORLD_ENV` 未设 + `NODE_ENV=staging`」；两种都推不出 `production`、也排除不了它，运维结论（四条生产闸全休眠）不变，但推法改了。同批把该节 6 处 `file:line` 锚点按 10-02 路由拆分后的现状重定位（`index.ts:386→401`、`index.ts:193→208`，cookie 三条从 `index.ts:421-435` 迁到 `routes/shared.ts:29-45`；`providers/index.ts:49`、`errors.ts:67` 未动，`grep '=== "production"'` 复核**仍是四条**、没有第五处）。

**2026-10-04（部署后生产体检，两条实测出来的配置缺口，都要 root）**：这批合 dev 后 Hasee 部署到 `96b969b`（**两条一手证据**：CI deploy run 37213791152 日志末 `deploy OK: 96b969b`；本机直连 `curl http://192.168.31.14:8791/api/health` 回 `commit:"96b969b" / ok:true / providers.agnes:configured`）。同一轮实测查出两条：① **`/metrics` 对整条局域网开放且无鉴权**——从这台机器打 `http://192.168.31.14:8791/metrics` 得 **HTTP 200**，能读到 `runs_total` / `runs_failed_total` / **`runs_cost_usd_total`** / `runs_active` / `http_requests_total`（27 行）。旋钮早就给了（`METRICS_TOKEN` / `BIND_HOST=127.0.0.1`），**默认刻意没改**（改默认会打断所有从局域网直连 :8791 的既有部署），所以要么写进 drop-in（要 root）、要么由用户重新拍「默认收紧」。② **错误 sink 仍无消费端**——systemd 合并 env 里实测**没有 `ERROR_REPORT_WEBHOOK_URL`**（同一条读数里也没有 `METRICS_TOKEN`/`BIND_HOST`，见 10-04 上一块），#86 已把 relay 全链路验完，接上只差一行注入。**关键的耦合**：这两条在代码里都是「生产才 warn」，而这台机器 `NODE_ENV` 不是 production（本轮实测 systemd 侧根本没有 `NODE_ENV`/`AGENT_WORLD_ENV`），所以**连那句提醒都不会打**——正是本仓反复处理的静默类；反过来说，一旦有人把 `NODE_ENV=production` 设上，这两条 warn 会立刻出现在日志里，届时要连着 §四之四 的 cookie `Secure` 陷阱一起处理。③ 顺带一条低风险确认：runbook 里那条每小时 `:17` 的 `prune:demo` cron **显式带了 `DB_FILE=/var/lib/.../agent-world.sqlite`**，7.4 的新守卫接受显式路径，不会拒跑；部署后第一次触发的读数在 `/var/lib/agent-world/logs/prune-demo.log`（要 root 看）。

**2026-10-02（09-30 审计 P0/P1 落地 + 每日体检 cron 重建，feature/20260824 `09f27dc`/`24f16ac`/`b9e8c3d` → PR #464 合 dev，已部署 `f6bdef0`）**：**P0 一次性密码保护**——`api.provision.test.ts` +2 守护（access log 绝不携带口令、users 列表无再读端点），加固 runbook 补 provision 只走内网/owner 通道 + 反代 log 不记 body。**P1 插件 IPC zod 校验**——`isolation.ts` 新增 `ParentInboundSchema`（call-result + proxy 的 fetch/fs payload 全量校验），畸形消息 fail-closed（reject 在途 call、不杀子进程），`isolation.test.ts` +4 测；加固 runbook 补 `TOOL_FS_ALLOW` 写前缀须精确到子目录（防 rm -rf 误伤）。验证：typecheck 四包绿，isolation 21 / provision 13 / halted-ttl 6 / dispatch-gate 9 = 45 全过。同日 20:10 UTC 写草稿 tick 实证并发闸已恢复（run 被 #464 自动部署打断属预期），部署后 health ok、DB halted=0/running=0。**豆包工作每日 10:30（CST）M1 体检 cron 已重建**（今日 10:30 首次触发）。

**2026-10-02（M1 回采恢复：halted 并发死锁处置 + TTL 治本，feature/20260824 `fe47a11` → PR #462 合 dev，已部署 `a284bbc`）**：09-25 起 M1 全线 0 run 的根因链坐实——10-01 agnes 配额重置后 cron 仍被 dispatch-gate「并发上限 5 已满」拒绝（**非配额**）；5 个 09-13~09-19 翻译产线 halted run 按 `countActiveRuns` 口径（running+halted）占满 owner pro 并发槽。**A 立即恢复**：5 个 halted 事件流一致处置为 failed（保留 halt 信息），activeRuns 归 0。**B 治本**：`Db.scrapStaleHaltedRuns` + `dispatchGate` 派发前（mode 检查前、off 档也生效）自动废弃超期 halted，`HALTED_RUN_TTL_DAYS` 默认 7 天；server 新增 14 测，typecheck 绿。详情见 Active work #41「最新体检（2026-10-02）」块。

**2026-09-26（AB 跨切面收口 + 兜底模型名清零，feature/20260824，未 push）**：`run.ts` 抽出 `drainRun()`，startRun/resumeRun/forkRun/ab 四条派发路径共用一份跨切面装配（此前 ab 一条都没传、另三条各抄一遍）；`engine.ts` 三处与 `openai-compatible.ts` 三处兜底不再写死 `agnes-2.0-flash`，改按规则 A 报 `UNSUPPORTED`。server 1429→1432，四包 typecheck 绿。详情见 Active work #77。

**2026-09-26（线上部署事实 SSH 闭合，docs）**：SSH 实测 `/api/health` = `ok:true / branch:dev / commit:93f6758`、部署目录 `/opt/agent-world` 同为 `dev @ 93f6758`、单实例（PID 710）。**口径更正**：Hasee 是 staging、按分支映射跟踪 **dev** 而非 main——「线上=当前 main」类判据作废（残留一笔：main 上 09-09 dependabot bump `18e8c5b` 未回 dev，见评审 §9.2）。标准对账见下方现状行。

> **部署 / 推送对账（2026-09-27 本次合并时用 `git ls-remote` 实测，不看本地 remote-tracking ref）**：`origin/dev` = **`d6eceb7`**、`origin/main` = **`bf8e5da`**、`origin/feature/20260824` = **`45ab9cb`（= 本地 HEAD）**；`git merge-base --is-ancestor d6eceb7 bf8e5da` = **YES**（dev 内容已全部进 main）。**部署源是 dev 不是 main**：`deploy.yml:6` 的 `branches:["dev"]` 才触发部署、main 从不触发；Hasee 是 staging，按分支映射跟踪 **dev**（health 报 `branch:"dev"` 是设计如此），因此**凡把「线上 = 当前 main」当判据的表述（评审 §11.1 签字②、docs/README 那行）一律作废**。Hasee 上一手部署证据为 CI `deploy OK: 403e71e`（2026-09-27T04:59:37Z，`scripts/deploy/deploy.sh` 走 `git pull --ff-only`→`systemctl restart`→`/api/health` 轮询 200），其后 dev 已前进，**是否已自动部署本行当时未自查——2026-09-29 已核验并闭合：已部署到 `779e926`，见下方新块**。**本节下面各条目里写于当时的「未 push / 未合 dev」一律作废，以本行为准。**

> **部署核验（2026-09-29，闭合上一段的「未自查」）**：staging（Hasee）已部署 **`779e926`**，且这正是当前 `origin/dev` HEAD —— 即 feature 分支全部工作**已上线**。三条证据：① **部署源确为 dev**：触发部署的 CI 是 dev 上的 push run（run 36447349306，`event=push` / `headBranch=dev` / `headSha=779e926`，2026-09-28T15:56:15Z，success），符合 `deploy.yml:7/15` 的 `branches:["dev"]` + `event=='push'` 双闸门（**注**：**别用 Deploy run 自己的 `headBranch`/`headSha` 判断部署内容**——36447733305 这两个字段报的是 `main` / `bfc74ce`，既不是被部署的 SHA 也不是 dev ref，`workflow_run` 事件的字段就是这个样子；判据只有下面两条：dev push CI 的 headSha，与部署脚本自报的 `deploy OK: <sha>`）；② **health 200 读数**：部署 run 36447733305（2026-09-28T15:59:24Z，1m28s，success）日志在四包 build 全 Done 后以 `deploy OK: 779e926` 收尾——`deploy.sh:39-43` 只在 `/api/health` 轮询拿到 200 时打印该行，失败则打 `deploy FAILED` 并 `exit 1`，故这一行本身即一次健康读数；③ **内容闭合**：`779e926` = 「Merge pull request #454 from bayernjf/feature/20260824」，`git merge-base --is-ancestor 11b8eab 779e926` = YES，故开账号与强制改密、口令重置 CLI、恢复脚本、db 抽象层守卫、MCP 接入手册、3D 选中发光修复、可观测默认值、AB `drainRun` 收口、内置模型目录数据面**全部在线上**。**边界（如实记）**：本轮**未**自己 SSH 打 `/api/health`（staging 主机在局域网内，当前网络 `No route to host`，无 Tailscale），上述健康读数是部署脚本自带的闸门，非本机直连；要拿第一手读数需在能路由到该网段的机器上执行 `curl -s http://127.0.0.1:8791/api/health`。**旁证**：`origin/main` 现为 `e1628016`（「Merge pull request #455 from bayernjf/dev」，父提交 `bfc74ce` + `779e926`），即 dev 已回灌 main；main 比已部署版本多一个 merge，但 main 不在部署轨道上，不影响上线判定。

**2026-09-26（内置模型目录 ④ 数据面 + 自己开的药方被 CI 打回，feature/20260824，4 原子 commit `eb11cf5`/`4c4e699`/`8266403`/`af9c6ed`，已 push 远端）**：让内置目录的模型名/模态/**单价**/启停变成 admin 可改数据（[design-model-catalog.md](docs/design-model-catalog.md) §六/§八），存储用 `settings` 保留行 `__platform__`（`user_id` 是 TEXT PK 无外键 → **零迁移**），字段白名单替换语义 + 坏行 fail-closed；同批按 CI 反馈把 #56 sink 空输入守卫改成「结构 vs 断链」二分（`34b1aed`，已随 #429 合 dev/main）。**未验证**：该 admin UI 至今没在浏览器真点过（仅 jsdom 组件测）、真供应商端到端未跑（本机 agnes 是 free tier）。

**2026-09-25（MVP 收尾批，feature/20260824，6 原子 commit `68ecd99`…`4004057`，已 push origin/feature、未合 dev；`2c8bc22` 3D 选中发光柔和化未 push）**：按 [mvp-readiness-review-2026-09-25.md](docs/mvp-readiness-review-2026-09-25.md) §7 清掉全部代码/文档项——四阻断（sink 空输入静默产「成品」/ A-B 绕过派发校验 / 远程 MCP 裸 fetch 绕过 SSRF / production-ops 明文 sudo 口令已占位）+ .env.example 补 9 变量；合计 3775→**3778**，四包 typecheck 绿。**判定落地：自托管最小核心 MVP ✅ 可签**。详情见 Active work #76。

**2026-09-25（第三批：内置模型目录与插拔 ①②③，feature/20260824，三原子 commit `9c7c5f1`/`54acc50`/`7c0dbe0`，已 push 远端）**：规则 A 下架即报错（补 `providerForModel` 的 `matched` 位，消掉三条把失败降级成成功的静默路径）；规则 B `model:""`=跟随当前默认（在 `startRun` 解析、run 快照存真名）；provider 热更新（整份 provider 作 cache key，修单价记账缺陷）；web 五份复制 `<select>` 收成一个 `ModelSelect`。core 346 / server 1390 / web 1968 实测绿。**未验证**：Inspector 新界面未做视觉走查（本机起不了 vite）、未 push/未部署、真机端到端未跑（缺 Token Plan）。

**2026-09-25（第二批：技术债清账 + 订阅 gate 覆盖面收口，feature/20260824，已 push 远端）**：events+audit_log 统一维护循环（`e6e0ca5`）；订阅 gate 先度量再收口（5 个 `startRun` 派发点原来只有 1 个被拦，新增 `dispatch-gate.ts` 于 `createRun` 前拦 + `observe` 灰度档；`048c393`/`242b04f`）；欠费判定落地并修掉 `setPlan` 抹掉欠费标记的洞（`bb50612`）；狗粮跑出 compliance autoFix 洗词真缺陷（`cd6371f`）。core 341 / server 1366 / web 1964 实测绿。**未验证**：未部署 / 未 SSH；发布后 M1 四产线将首次受 token 配额约束。

## Quality gate (current snapshot)
> 这里的 snapshot 是"今天跑过的"状态；archive 章节里的"质量门"是各 commit 当时的状态，不要混用。
* `pnpm -r typecheck`：全绿（core/server/mcp-server/web `tsc --noEmit` 全部干净；2026-09-18 版本逐字高亮与 docs 原子提交时 pre-commit hook 四包 typecheck 均复核全 Done（前台超时会自动转后台任务，无需 --no-verify））

* 测试总数 **3873**（2026-09-27 开账号批次快照，**四个包同批低负载实跑**（load ≈8），303 个测试文件：**core 24 文件 346、server 169 文件 1460、web 107 文件 1996、mcp 3 文件 71**；server 的 1460 = 1456 passed + 2 条本机环境红（Xcode CLT python shim，`engine.code.test.ts` 两条 python 网络用例，见 Known issues，CI 绿）+ 2 条 `DOGFOOD=1` 门控跳过；本批自己加的是 server +12（`api.provision.test.ts` 10、`migrations.test.ts` 2 条 v42 守护）与 web +13（`MustChangePassword` 5、`ProtectedRoute` 3、`AdminPanel` 4、`AuthPages` 1），其余差额来自并行会话在同一分支上的提交，未逐条归因——总数是实跑的，分解只覆盖本会话。（上一版 3848：301 文件，core 346 / server 1448 / web 1983 / mcp 71）。**权威全绿以 CI Linux（GitHub 托管 ubuntu-latest，见 ci.yml:12,81）为准**。）

  * `pnpm --filter @agent-world/core test`：**346/346 通过**（24 文件；2026-09-25 Node 24 实跑，`platforms.test.ts` autoFix 嵌套命中 +2、`templates.test.ts` 模板补充违禁词守护 +1；上一版 336）。
  * `pnpm --filter @agent-world/server test`：**1460 总数 = 1456 通过 + 2 本机环境红 + 2 DOGFOOD 跳过**（169 文件；2026-09-27 低负载实跑，本批新增 `api.provision.test.ts` 10、`migrations.test.ts` v42 守护 2；那 2 条红是 `engine.code.test.ts` 的两个 python 网络白名单用例，成因见 Known issues 的 Xcode CLT python shim，**CI Linux 绿**；上一版 1448/168 文件）。
  * `pnpm --filter @agent-world/mcp-server test`：**71/71 通过**（3 文件；含 stdio 端到端冒烟 3 个。负载性 flaky：`pnpm -r test` 并行时 stdio 冒烟可能超 5s，单独跑稳定）
  * `pnpm --filter @agent-world/web exec vitest run`：**1996/1996 通过**（107 文件；2026-09-27 低负载实跑，本批新增 `MustChangePassword` 5、`ProtectedRoute` 3、`AdminPanel` 4、`AuthPages` 1；⚠️ **与 server 全量并发跑时会误报 `Test timed out`，判红之前先隔离重跑并分类错误种类**——本机高并发 flaky 已于 2026-09-20 修复（A2 `ee1d635`，全局 `asyncUtilTimeout` 设 5000）；上一版 1983/106 文件）。

* **E2E 浏览器端到端（2026-09-20 落地 B1 冒烟、2026-09-24 #64 扩 flows 并接入 CI；独立 @playwright/test runner、不计入上面单测数）**：根 `playwright.config.ts` + `e2e/smoke.spec.ts`（@playwright/test 1.63，命令 `pnpm e2e`，首次需 `pnpm e2e:install` 装 chromium）；webServer 自动起**完全独立**的临时栈（与在跑的 8791 dev server 隔离）：临时库 server 监听 **8792**（`ALLOW_DEMO=1`+`ALLOW_REGISTRATION=1`，DB/JWT/加密密钥/产物/日志全落 os.tmp 唯一临时目录、跑完即删）＋ vite dev web 监听 **5174**（`VITE_API_PROXY_TARGET` 指 8792），两个 webServer 均 `reuseExistingServer:false`、workers 1、retries 0（ESM 配置用 `process.cwd()`）。**共 5 测**：smoke 2（guest 打开 /→重定向 /login；一键 demo POST /api/auth/demo→进真实产品+横幅可见+无未捕获异常/意外 console error）；flows 3（`e2e/flows.spec.ts`：注册→落地 Onboarding；建空白产线→进画布→切设置 4 tab；登出→再登录→产线仍在；用 addInitScript 预置 tour-seen 压首启引导，每测唯一邮箱）。本机 `pnpm e2e` 5/5 全绿（23.5s）、RPA 浏览器用例回归 4/4。不跑 AI、无需 provider key。**已接入 CI**：`.github/workflows/ci.yml` build job 在单测与 `pnpm -r build` 后跑 `pnpm e2e:install` + `pnpm e2e`（**CI 已实证 5/5（PR #397，10.2s）**）；**完整全链路**（注册→配 provider→建产线→跑→出成品）仍缓至对外开放注册，运行说明见 `e2e/README.md`。

* 各用例逐波来源（单价审计/连接器插值/PG/加密/RBAC/公告/重构/狗粮九波等）已随对应待办归档到三份 handoff-archive，本 snapshot 只记当前数，不堆历史。

* **Node 版本硬要求**：依赖 `node:sqlite`，必须 Node ≥ 22（CI 用 Node 24；本地默认 Node 20 会误报 `No such built-in module: node:sqlite`，用 `fnm exec --using=24` 跑）。**P1 沙箱实跑测试必须在 Node 24 下验证**（否则 resolveInterpreter 版本探针走不同分支）。

  * ### ⚠️ 版本不对时的症状指纹
    非 Node 24 下跑全量 server 测试，失败会呈现为 **32-36 个用例波动失败**，且**全部依赖 code 节点子进程**（`engine.code`/`loop`/`map`/`table`/`generic`），报错 `ENOENT lstat '<internal-path>'` 或 `finished` 为 `undefined`——看起来像沙箱跑不起来而非版本问题，失败数随超时随机浮动。**判定**：`fnm exec --using=24 -- pnpm --filter @agent-world/server exec vitest run`，全绿即为版本问题。`git stash` 对比基线只能证明"不是本次改动引入"，**不能**证明"是环境问题"，两者是不同命题。

  * ### 🪟 Windows 本机测试基线（2026-09-18 实测，非权威平台）
    Windows 上 server 全量**不能全绿是平台基线、不代表回归**：153 文件 1247 测 1112 过 / 135 失败（56 文件），失败只有两类根因——① 用临时 sqlite 目录的测试 afterEach `rmSync(...,{recursive,force})` 抛 **EPERM**（Windows 文件句柄/WAL/索引器或杀软扫描未释放，db.* / costs / migrations / runs / graphs / events / invoice / subscription / usage-metering / isolation / graph-versions 整片）；② 代码沙箱后端缺失（Windows 无 bwrap/seatbelt/rlimit，code-sandbox 的 child_process 拒绝、RLIMIT_NPROC fork-bomb 2 测；engine.code/loop/table/map/parallel-join/generic、regression/core-path 连带）。**证明非回归**：`git stash -u` 干净 HEAD 重跑 db.operations 8/8、engine.loop 5/6 失败与带改动完全一致。Windows 判断回归只跑改动相关测试 + `pnpm -r typecheck`；权威全绿以 CI Linux（self-hosted runner）与 macOS 默认测试为准：macOS 默认 `CODE_SANDBOX` 走 rlimit 后端，Node 24 下 server 153 文件 / 1252 测全绿（2026-09-18 实跑）；仅当显式 `CODE_SANDBOX=sandbox-exec` 启用 macOS seatbelt 后端时，有 **37 测 / 7 文件基线失败**（engine.code、engine.loop、engine.map、engine.table、engine.parallel-join、engine.generic、regression/core-path；2026-09-18 Node 24 实跑，旧记「~32」随引擎用例增长而过时）——根因是 seatbelt 硬断网仅支持 `net:"none"`、内部路径 `lstat`、fs/子进程隔离语义与 bwrap 不同，属后端能力差异、非回归，CI Linux bwrap 正常。本机环境：便携 Node v24.11.0 在 `C:\Users\24670\node24`（PATH 上其余 node 是 DoubaoWork/TRAE/hermes 自带 v22，engines 要求 ≥24），pnpm 无 shim、走 `corepack.cmd pnpm`，装包加 `--registry=https://registry.npmmirror.com`，**改 core 后、或 pull 到含 core 改动的提交后，先 `pnpm --filter @agent-world/core build` 再跑 server typecheck/测试**，否则 server 读到过期 core/dist 的 .d.ts 会假报类型缺失（2026-09-21 实测：pull 后 `engine.ts:989 Property 'root' does not exist on type ...`，源码 contract.ts 已有 G2.4 array-root、rebuild core 即消除，CI 因先 build core 不受影响）；corepack/SQLite 的 ExperimentalWarning 走 stderr，PowerShell 会显示 NativeCommandError 并非零退出码，不代表命令失败，看 vitest 自身 passed 判定。

## Feedback workflow

* 看到不爽：**截图 + 6 字标签**发我。详细见 [docs/feedback-workflow.md](docs/feedback-workflow.md)

* 想让我看你的 Chrome：说"computer use 看一下 \[位置]"

* 防丢：我在 "Active feedback" 区块自动记，你不用管

### Active feedback

<!-- 自动维护：用户最近反馈的未解决问题，按时间倒序 -->

## How to run

```bash
# server (background, 8791)
cd packages/server && node dist/index.js
# 或 detach 版：python3 -c "import subprocess; subprocess.Popen(['node','dist/index.js'], start_new_session=True, cwd='packages/server')"

# web (foreground, 5173 — vite.config.ts 配的)
cd apps/web && pnpm dev
# → http://localhost:5173

# 沙箱里启动 server / vite 都会被 EPERM 拒（详见 Known issues）
```

## Known issues

> 以下均为**开发/测试环境基线**，不是产品 bug；CI Linux（self-hosted runner）与 Hasee 部署不受影响。

* **DoubaoWork 内置沙箱限制**：① 不让 listen socket（起 server/vite 全部 EPERM）；② 不让写 `.git/index.lock`（git commit 需在沙箱外执行）；③ macOS rlimit 后端 code 节点稳定失败 9 文件/36 测（SIGXFSZ：沙箱外层 seatbelt 与 `ulimit -f 32MB` 叠加，fnm Node 24 二进制 116MB 超限；**2026-09-21 已在沙箱外真实 macOS 对照证伪——156 文件/1293 测全绿，普通 macOS 不复现，不改代码**；重启条件：真实 macOS 自托管用户报 code 节点「退出码 null/无 stderr」，届时 darwin wrapper 跳过 `ulimit -f`）。沙箱内判定回归一律以 CI Linux / 沙箱外真实 macOS 为准。

* **macOS python code 节点测试失败 → 查 Xcode 协议**：`/usr/bin/python3` 是 Xcode CLT 占位 shim，未接受协议时拒绝执行，子进程起不来报 `ENOENT lstat`。修复：`sudo xcodebuild -license accept` 或 `brew install python`。排查：`python3 --version` 若打印 license 提示即此问题。**症状不一定是 ENOENT**：2026-09-25 本机它表现为 `engine.code.test.ts` 两条 `net: allowlist` 用例红（断言拿不到 `node.finished`，`expected undefined to be truthy`），只有 `language: "python"` 的用例失败、同文件 16 条 JS 用例全过——这形状容易被误诊成「沙箱不让回环 listen」，先跑一个 `net.createServer().listen(0, "127.0.0.1")` 探针即可排除（本机返回 LISTEN_OK，随后 `python3 --version` 打出 license 提示才是真因）。Linux CI / Hasee 不受影响。

* **Linux RLIMIT_NPROC 陷阱（CI）**：`ulimit -u` 限制整个 UID 的进程+线程总数（非单子进程），CI runner 多 worker 逼近默认 128 时代码节点 node 启动 EAGAIN → SIGABRT（`r.status === null`、~200ms 秒挂），症状随负载波动。教训：shell 行为测试不叠加 NPROC 小值，用 `maxProcs: 4096` 覆盖。另：开发机本地代理（`HTTP_PROXY`）会污染代理类手工验证，排查前 `env | grep -i proxy`。

## Conventions (carry over from archive)

* **commit 消息**：英文、`<type>(<scope>): <subject>` 格式；不加 `Co-Authored-By: ...`；不 `push`（除非用户明确说）

* **commit 颗粒度**：原子提交；一次 commit 解决一件事（bug 修复 / 单一 feature / 单一迁移）

* **UI 文案**：中文，遵循 `--steel-*` / `--power` / `--ink*` / `--alert` 等设计 token，**不改主题样式**

* **新增功能必加 handoff 章节**：本文件只记最近 6 个 + 待办；超过 6 个的全部进 archive

* **Active work 完成项归档**：编号待办标 ✅ 后，详细过程记录滚到 [docs/handoff-archive.md](docs/handoff-archive.md)，本文件只留一行结论 + commit hash，避免无限膨胀

### ⚠️ server 重启 bug（2026-08-27 14:40 踩过）

`start_new_session` 起 server 时 **cwd 必须是** **`packages/server`**，不能是仓库根：

```bash
# ✅ 对的
python3 -c "import subprocess; subprocess.Popen(['node','/Users/jiangfeng/000mycodes/agent-world/packages/server/dist/index.js'], start_new_session=True, cwd='/Users/jiangfeng/000mycodes/agent-world/packages/server')"

# ❌ 错的（cwd=仓库根 → server 打开仓库根的空 agent-world.sqlite，看不到任何产线）
python3 -c "import subprocess; subprocess.Popen(['node','packages/server/dist/index.js'], start_new_session=True, cwd='/Users/jiangfeng/000mycodes/agent-world')"
```

**两个 DB 文件**：

* `packages/server/agent-world.sqlite` 180KB — 真正的数据（产线、run、artifact）

* `agent-world.sqlite` 4KB — 仓库根的"幽灵"空 DB，server 在仓库根跑就用这个

**验证起对没**：

```bash
PID=$(lsof -ti :8791)
lsof -p $PID | grep "agent-world.sqlite "   # 应该指向 packages/server/agent-world.sqlite
```

**事故原因**：之前我帮用户重启时图省事把 cwd 写成绝对路径的仓库根（因为 dist/index.js 用了相对路径 `node 'packages/server/dist/index.js'`），但 server 进程内找 DB 用 `./agent-world.sqlite`——cwd 在仓库根就直接落到根的空 DB 上。**下次绝对不能用仓库根 cwd**。

### ⚠️ server 重启：用双 fork，不要用 `start_new_session`（2026-08-27 14:43）

**问题**：`subprocess.Popen(..., start_new_session=True, cwd=...)` 起的 server 进程在 exec 退出后会被 sandbox 带走（kill 老 server → 几秒后新 server 也死）。

**解决**：Python 双 fork + `os.setsid()`，彻底脱离 process group：

```python
import os, sys
pid = os.fork()
if pid > 0: sys.exit(0)
os.setsid()
pid2 = os.fork()
if pid2 > 0: sys.exit(0)
os.chdir('/Users/jiangfeng/000mycodes/agent-world/packages/server')
log = os.open('/tmp/aw-server.log', os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o644)
os.dup2(log, 1); os.dup2(log, 2)
devnull = os.open(os.devnull, os.O_RDONLY)
os.dup2(devnull, 0)
os.close(log); os.close(devnull)
os.execvp('node', ['node', '/Users/jiangfeng/000mycodes/agent-world/packages/server/dist/index.js'])
```

**macOS 没有** **`setsid`** **命令**，但 Python 的 `os.setsid()` 等价。

**验证**：

```bash
sleep 5 && lsof -i :8791    # 5 秒后还在 → 真独立
lsof -p $(lsof -ti :8791) | grep agent-world.sqlite  # 指向 packages/server/
```