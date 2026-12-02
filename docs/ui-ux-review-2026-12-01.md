# agent-world UI/UX 评审（2026-12-01）

> 范围：`apps/web/src` 的 React 应用壳、画布工作区、Settings/确认弹窗、Toast 与命令面板。
> 方法：`ui-ux-pro-max`（Accessibility / Touch / Layout / Navigation 检查表）、`redesign-existing-projects`（现有产品视觉审计）、`design-system`（令牌与状态规范）。
> 边界：第一至四轮为静态源码审计；第五轮起在隔离栈（API 18792 / Web 5177）做运行时交互与 axe 复验，结论以运行证据为准。

## 结论

设计系统基础是 14 个 Tier 0 产品里最完整的之一：三层令牌、明暗主题、8pt 间距、字号/圆角/阴影刻度、`--z-*` 层级、全局 `prefers-reduced-motion` 兜底、Toast `role="status"`、命令面板具备 `role="dialog"` + `aria-modal`。主要短板不在“好不好看”，而在**模态可访问性不统一、桌面端硬约束没有显式声明、密集小字号**。

## 发现

| 编号 | 优先级 | 问题 | 证据 | 影响 | 建议 | 验收 |
|---|---|---|---|---|---|---|
| AW-01 | P1 | 多数模态缺少 dialog 语义与焦点治理 | `components/ABDialog.tsx`、`AccountDialog.tsx`、`ConfirmDialog.tsx`、`AdminPanel.tsx` 等使用 `.modal-backdrop` + `.modal`，未设置 `role="dialog"`/`aria-modal`/`aria-labelledby`，也没有焦点陷阱；仅 `CommandPalette.tsx` 有 `role="dialog"`、`aria-modal` | 读屏用户不知道进入了弹层；Tab 可移到背景控件；Esc 行为各弹窗不一致 | 抽一个 `Dialog` 基础组件，统一 `role`、`aria-modal`、标题关联、初始焦点、焦点循环、Esc/遮罩关闭、关闭后焦点归还 | 用键盘完成“删除/确认/设置”流程，Tab 不逃出弹层；读屏播报标题；关闭后焦点回到触发按钮 |
| AW-02 | P1 | 桌面端布局没有断点或最小宽度声明 | `styles.css` 除 `@media (prefers-reduced-motion: reduce)` 外无任何 `@media`；`.app` 固定 `height:100vh`，`.workspace` 为 `264px 1fr`，Inspector 还可拖拽加宽 | 小屏/分屏/平板上工作区被固定侧栏挤压，画布可用宽度不足，且没有“仅支持桌面”的显式提示 | 明确产品定位：若桌面专用，设置 `min-width` 与不支持提示；若要支持平板，增加 1024/768 断点，侧栏改为可折叠抽屉 | 1280、1024、768 三档宽度下画布不被遮挡，侧栏可收起；或文档明确声明桌面专用 |
| AW-03 | P1 | 大量 10px 文本与 13px 正文基准 | `styles.css` 中 `font-size: 10px` 出现数十处；`--text-xs: 11px`、`--text-base: 13px` | 长时间盯盘疲劳；系统放大字体时布局易断；低于常见 12px 辅助文本下限 | 将 10px 仅保留给画布内极短标记；面板标签、状态、表格辅助文本提升到 11–12px；正文 14px | 关键路径无 10px 正文；200% 字体缩放不截断关键标签 |
| AW-04 | P2 | 图标按钮以 `title` 代替可访问名称 | `stage__control-toggle`、`stage__inspector-toggle` 使用 `‹`/`›`，只有 `title`；画布工具栏同类按钮多依赖 `title` | 触屏与读屏用户难以判断按钮用途；`title` 不是稳定的可访问名称 | 为图标按钮补 `aria-label`，折叠类按钮补 `aria-expanded`；保留 `title` 作为鼠标提示 | 每个图标按钮有可访问名称与状态；键盘可操作 |
| AW-05 | P2 | `window.alert/confirm` 仍与 Toast/ConfirmDialog 并存 | 静态扫描命中 22 处 `window.alert/confirm` | 阻塞主线程、样式不可控、与产品视觉割裂；移动端体验差 | 全部替换为现有 Toast 或 `ConfirmDialog`；危险操作使用 danger 样式 | 代码中无 `window.alert/confirm`；错误/确认均走统一组件 |
| AW-06 | P2 | 缺少 skip link 与全局焦点顺序说明 | 应用壳没有“跳到主内容”链接；画布、侧栏、Inspector 均在 Tab 顺序内 | 键盘用户进入页面后需多次 Tab 才能到画布 | 在 `.app` 顶部加入 skip link，指向 `main.stage`；为画布区域提供可聚焦容器与快捷键说明 | Tab 第一次即可跳到主内容；画布有明确键盘入口 |
| AW-07 | P2 | 空态/错误态不统一 | Onboarding 有专门空态，但画布错误、历史加载、评审队列各自实现 | 同类“没有数据/加载失败”表达不一致，用户难以判断该重试还是该创建 | 复用统一 `AsyncState`（loading/empty/error + retry），错误区分“空”和“失败” | 每个异步面板具备三态；错误有重试且不伪装成空态 |

## 正面证据

- `styles.css` 顶部定义了 primitive → semantic 令牌，明暗主题通过 `[data-theme="light"]` 覆盖；间距/字号/圆角/阴影/动效均为刻度制。
- 关键自定义控件已有 `:focus-visible`：`.minimap__zoom button`、`.plant`、`.gallery-card`、`.canvas-toolbar__btn` 等。
- `@media (prefers-reduced-motion: reduce)` 全局降级动画。
- `Toast.tsx` 使用 `role="status"`；`CommandPalette.tsx` 具备 dialog 语义。

## 建议实施顺序

1. **AW-01 统一 Dialog**：影响设置、删除、分享、评审等全部高频流程，先做基础组件。
2. **AW-02 明确桌面边界**：先写产品约束，再决定是否投入平板适配。
3. **AW-03/AW-04 可读性与图标名称**：低风险、全局收益。
4. **AW-05/AW-06/AW-07 收口**：替换阻塞弹窗、补 skip link、统一异步状态。

## 待确认

- agent-world 是否承诺移动端/平板使用？若否，应在 README 与界面显式声明“桌面工作站”，避免用沉默的固定布局承担移动端访问。
- 画布 10px 标签是否属于“视觉密度”设计目标？若是，需要给用户提供“紧凑/舒适”密度切换。

## 修复状态（2026-12-02）

| 编号 | 状态 | 落点 |
|---|---|---|
| AW-01 | 已修复（关键流程） | 新增共享 `Dialog`：`role="dialog"`、`aria-modal`、标题自动关联、初始焦点、Tab 圈定、Escape/遮罩关闭、body 滚动锁定、焦点归还；迁移 ConfirmDialog、ABDialog、ABReport、AccountDialog、AdminPanel、ClaimDialog、ModelAssignModal、NewGraphDialog、Settings、VariablesModal。低频 raw modal 仍待后续迁移。 |
| AW-02 | 已修复 | 明确为桌面工作站：`<1024px` 隐藏工作区并显示边界提示；README 增加 `Desktop workstation boundary`；`.stage` 改为纵向 flex，画布充满剩余高度；1024 下 HUD 压缩到 93px 单行动作区。 |
| AW-03 | 已修复 | `--text-xs` 11→12、`--text-sm` 12→13、`--text-base` 13→14；`styles.css` 无 10px 声明，原 10px 统一为 11px；minimap 缩放文字 9→11px。 |
| AW-04 | 已修复（关键路径） | 关闭图标按钮统一 `aria-label`；控制/检查器开关补 `aria-expanded`/`aria-controls`；日历上/下月、FailurePanel、SourceImages 图标按钮补名称。 |
| AW-05 | 已修复 | 新增 `useConfirmAction` 与 `PromptDialog`；VersionPanel、KnowledgePanel、RunCompare、ReviewQueue、ControlPanel 全部移除 `window.alert/confirm/prompt`。 |
| AW-06 | 已修复 | `.skip-link` 指向 `#main-stage`；`main.stage` 可聚焦；HUD 品牌改 `h1`，控制面板/检查器补地标名称。 |
| AW-07 | 已基本修复（第二轮扩展） | `AsyncState` 覆盖 ReviewQueue、VersionPanel、KnowledgePanel、CostReport、EvalReport、RunHistory、BatchManager、PublishTargets、ABReport、CollaboratorsModal、PerformanceDashboard、ProductGallery：加载失败显示错误与重试，不再伪装空态。CostReport、EvalReport、BatchManager、PublishTargets、CollaboratorsModal、PerformanceDashboard 迁移到 `Dialog`；ProductGallery 保留其特殊 overlay 结构未迁移。 |

### 验收记录

- `pnpm typecheck` 通过；`pnpm -C apps/web test`：114 文件 / 2062 测试通过；`pnpm -C apps/web build` 通过（既有 >500kB chunk 警告保留）；`pnpm lint` 退出 0（既有 hook dependency warnings）。
- Playwright 隔离实例（API `127.0.0.1:18792`、Web `127.0.0.1:5177`，账号 `aw-ui-test@example.com`）：
  - 1280×900、1024×768 工作台可进入，画布填满剩余高度，1024 HUD 单行动作区无换行。
  - 768×900 显示桌面工作站边界提示，无工作区控件。
  - Account 对话框 `role=dialog`、标题关联、焦点移入、Escape 关闭、焦点回到 Account 触发按钮；Settings 对话框同样具备 dialog 语义。
  - axe-core：1280 工作台 0、1024 工作台 0、Review Queue 对话框 0、768 边界页 0。
- 截图：`/tmp/aw-app-1280.png`、`/tmp/aw-app-1024.png`、`/tmp/aw-app-768.png`、`/tmp/aw-account-dialog.png`、`/tmp/aw-review-dialog.png`。

### 保留项（第一轮记录，已关闭）

> 以下为第一轮记录；所列项已在第二至第五轮关闭，最终见文末「原保留项清零（2026-12-02）」。

- 低频 raw `.modal-backdrop` 当时尚未全部迁移 `Dialog`（FeedbackModal、BrandAssets、CalendarView、OperationsDashboard、CommandPalette、UpgradeGate 等）；ProductGallery 主弹窗保留 raw backdrop 以承载 detail/run 叠加层。
- 画布固定 `viewBox 1440×640` 在当时窄高窗口存在上下信箱区，已用画布底色消除视觉断层，未改坐标系统。
- `pnpm lint` 当时为 59 条 hook dependency warnings 属既有或本轮新增技术债，未作为失败门。

## 第二轮修复（2026-12-02）

### AW-07 报表与历史异步状态

- `CostReport.tsx`、`EvalReport.tsx`：`load` 增加 `catch`，失败清空 `report` 并写入 `loadError`；加载/空/错误三态改由 `AsyncState` 渲染，错误态提供“刷新”重试。
- 两个报表弹窗由手写 `.modal-backdrop`/`.modal` 迁移到 `Dialog`，Escape、背景点击和焦点管理统一由基础组件接管。
- `RunHistory.tsx`：新增独立 `loadError`，列表请求失败时显示错误与重试，并阻止错误态落入“没有匹配的运行”空态；重跑失败仍走原 `errorMsg`。
- i18n：`modals.reports.loadFailed`、`run.history.loadFailed` 中英文补齐。
- 验证：
  - `pnpm -C apps/web typecheck` 通过。
  - `pnpm -C apps/web test`：114 文件 / 2064 测试通过（新增 CostReport、EvalReport 失败重试各 1 例）。
  - `pnpm -C apps/web build` 通过，保留既有 >500kB chunk 警告。
  - 运行时与 axe 未重跑；第一轮 1280/1024/Review 对话框/768 边界基线仍有效，本轮改动范围为报表与历史内部状态。
- 提交：`15a7a7f2 fix(web): surface report and history load errors`。

### AW-07 剩余异步面板三态收口

- `BatchManager.tsx`、`PublishTargets.tsx`、`ABReport.tsx`、`CollaboratorsModal.tsx`、`PerformanceDashboard.tsx`：`load` 的 `catch` 从 `/* ignore */` 改为写入独立 `loadError` 并清空数据，三态改由 `AsyncState` 渲染，错误态带“刷新”重试，不再把失败渲染成“暂无数据/空态”。
- `ProductGallery.tsx`：`listArtifacts` 与 `listRuns` 两个加载路径分别新增 `productsError`/`runsError`，失败不再落到 `noProducts`/`noRuns` 空态；`ArtifactDetail`/`RunProductViewer` 原已用 `err` 区分失败，保持不变。
- `BatchManager`、`PublishTargets`、`CollaboratorsModal`、`PerformanceDashboard` 由手写 `.modal-backdrop` 迁移到 `Dialog`（Escape/背景点击/焦点由基础组件接管）；`ProductGallery` 因 detail/run 叠加层布局保留原结构。
- i18n：`batchManager.loadFailed`、`publishTargets.loadFailed`、`abReport.loadFailed`、`performance.loadFailed`、`productGallery.productsLoadFailed`/`runsLoadFailed` 中英文补齐。
- 验证：
  - `pnpm -C apps/web typecheck` 通过。
  - `pnpm -C apps/web test`：114 文件 / 2070 测试通过（新增 6 例“失败显示错误并可重试/不再伪装空态”）。
  - `pnpm -C apps/web build` 通过，保留既有 >500kB chunk 警告；`pnpm lint` 退出 0、59 warnings（既有 hook dependency warnings）。
  - 运行时与 axe 未重跑；第一轮 1280/1024/Review 对话框/768 边界基线仍有效，本轮改动范围为面板内部异步状态与 Dialog 迁移，均有对应组件测试覆盖。
- 当轮未完成（已在后续轮次关闭）：ProductGallery 主弹窗的 raw backdrop、其余低频 modal 迁移仍待 AW-01 延续项处理；画布固定 viewBox 未改。

### AW-07 低频弹窗与叠层收口（第三轮）

- `FeedbackModal`、`BrandAssets`、`CalendarView`（含 `PlanDrawer`）、`OperationsDashboard`、`CommandPalette` 由手写 `.modal-backdrop` 迁移到 `Dialog`；各自维护的 Escape 监听删除，Escape、背景点击、焦点陷阱与滚动锁统一由基础组件接管。
- `BrandAssets`、`CalendarView`、`OperationsDashboard` 的 `load` 从 `/* ignore */` 或仅 inline 错误改为 `loadError` + `AsyncState` 三态：首次失败显示错误与“刷新”，不再渲染空列表、空网格或空工作台；`OperationsDashboard` 轮询已有数据时保留数据并显示错误横幅。
- `Dialog` 新增 `backdropClassName`；`ProductGallery` 主弹窗、`ArtifactDetail`、`RunProductViewer` 改为嵌套 `Dialog`，由 dialog stack 保证 Escape 只关闭最上层；`.gallery-detail` 的 z-index 提升为 `calc(var(--z-modal) + 10)`，避免被主弹窗遮挡。
- i18n：`brandAssets.loading/loadFailed/deleteFailed`、`calendar.loading/loadFailed`、`operations.loading/loadFailed` 中英文补齐。
- 验证：
  - `pnpm -C apps/web typecheck` 通过。
  - `pnpm -C apps/web test`：114 文件 / 2074 测试通过（新增 BrandAssets、CalendarView、OperationsDashboard 失败重试 3 例，ProductGallery 嵌套 Escape 1 例）。
  - `pnpm -C apps/web build` 通过，保留既有 >500kB chunk 警告。
  - `pnpm lint` 退出 0、58 warnings（既有 hook dependency warnings）。
  - 运行时与 axe 未重跑；本轮为弹窗容器与组件内部状态，均有组件测试覆盖。
- 当轮未完成（已在后续轮次关闭）：`FormConnectorModal`、`UpgradeGate`、`ReviewQueue`、`AnnouncementBell`、`InvoiceList`、`BrandTermsModal`、`ProductLibrary`、`RunHistory`、`GlossaryModal`、`AnnouncementManager`、`TemplateFieldDialog`、`TriggersPanel` 仍为手写 backdrop，留待 AW-01 延续。

### AW-07 剩余手写弹窗收口（第四轮）

- `RunHistory`、`TriggersPanel`、`AnnouncementManager`、`BrandTermsModal`、`ProductLibrary`、`ReviewQueue`，以及 `AnnouncementBell` 的两个真实浮层（公告详情、critical 强制确认）全部迁移到 `Dialog`；`AnnouncementBell` 的 critical 弹窗使用 `closeOnBackdrop={false}` + `closeOnEscape={false}`，只保留“我已知晓”出口。
- `Dialog` 补齐三个透传口：`panelRef`、`onKeyDown`、`testId`，分别服务 `ReviewQueue` 的面板聚焦与快捷键所有权、`UpgradeGate` 既有测试契约。`ReviewQueue` 保留 panel 级快捷键拦截，但删除重复的 Escape 分支，交给 dialog stack 判断最上层。
- 静默失败收口：`BrandTermsModal`、`ProductLibrary` 的 `catch { /* ignore */ }` 与 `AnnouncementManager` 的 `fetch(...).catch(() => undefined)` 改为清空数据 + `loadError` + `AsyncState` 错误态和“刷新”；`TriggersPanel` 将加载失败从动作失败中拆出为独立 `loadError`。
- i18n：`brandTerms.loading/loadFailed/deleteFailed`、`productLibrary.loading/loadFailed/deleteFailed`、`triggers.loading`、`announcements.manager.loading/loadFailed` 中英文补齐。
- 验证：
  - `pnpm -C apps/web typecheck` 通过。
  - `pnpm -C apps/web test`：114 文件 / 2078 测试通过（新增 BrandTermsModal、ProductLibrary、AnnouncementManager 失败/重试 4 例）。
  - `pnpm -C apps/web build` 通过，保留既有 >500kB chunk 警告。
  - `pnpm lint` 退出 0、57 warnings（既有 hook dependency warnings）。
  - 运行时与 axe 未重跑；本轮为容器替换与内部状态，均有组件测试覆盖。
- 至此 `apps/web/src` 内已无手写 `.modal-backdrop`；弹窗统一由 `Dialog` 承担 Escape、背景关闭、焦点陷阱、滚动锁与叠层顺序。

### 运行时复验与 light theme 对比度收口（第五轮）

- 隔离栈：`PORT=18792 DB_FILE=/tmp/aw-verify.db ALLOW_DEMO=1 ALLOW_REGISTRATION=1 pnpm exec tsx src/index.ts` + `VITE_API_PROXY_TARGET=http://localhost:18792 vite --port 5177`，未触碰开发库与既有容器。
- `pnpm e2e` 5 个 spec 全通过（注册、建线、设置标签、登出重登、guest、demo）。
- 弹窗运行时（Playwright，1280×900 与 1024×768）：Run history、Glossary、Reviews、Settings 均 `opened=true`、焦点进入面板、`aria-modal=true`、Escape 关闭、焦点归还触发按钮，`pageerror` 为空；对话框可访问名分别为 Run history / Terminology Cheat Sheet / Review Queue / Settings。
- axe WCAG 2A/AA：1280 画布 0、1280 Review Queue 0、1024 画布 0；768 已登录 onboarding 暴露 1 条 `color-contrast`（11 节点，light theme）。
- 修复：新增前景专用令牌 `--accent-text`（dark 沿用 `--power`，light 用 `#8a5a00`），68 处 `color: var(--accent)` 改为 `--accent-text`；light 的 `--text-tertiary`/`--ink-faint` 由 `#7a8590`/`#5d707c` 调深到 `#52646f`。边框与填充仍用 `--accent`，配色不变。
- 对比度：`#52646f` on 白 6.16、on `#eef1f3` 5.43、on `#e4e8eb` 5.00；`#8a5a00` on `#e4e8eb` 4.81。
- 复测：1280 与 768 已登录 onboarding axe 均 0 violations；`typecheck` 通过、114 文件 / 2078 测试通过、`build` 通过、`lint` 退出 0（57 warnings）。
- 提交：`fix(web): lift light-theme text contrast to AA`。

### 原保留项清零（2026-12-02）

- **画布 viewBox 响应式**：`apps/web/src/canvas/board.ts` 新增 `boardViewBox(stage)`，保持 1440×640 逻辑板不变，按舞台宽高比向上下或左右对称扩展 viewBox；`Canvas.tsx` 用 `ResizeObserver` 更新 viewBox，backdrop 与 pan-surface 覆盖扩展区域；`Minimap.tsx` 的可见矩形改用扩展后的 viewBox 计算。新增 `board.test.ts` 4 例（原生、窄高、超宽、未测量回退）；E2E 在 1024×768 与 1600×600 下断言 viewBox 比例与 SVG 实际比例一致、窄高时高度 >640 且 y<0、超宽时宽度 >1440 且 x<0。
- **lint warnings 清零**：`pnpm lint`（biome）从 57 条 `useExhaustiveDependencies` 降到 0 warnings；自动修复 21 个文件后，手工把 `nameTaken/reportDuplicate/groupByGroup/runItem/acceptFile/setMainTab/triggerTabFlash/load/loadRuns` 等包 `useCallback`，并用 `tRef`/`void dep` 保留 mount-once 与语义依赖。`Canvas3D` 的 mount-once effect 保留 1 处带理由的 `biome-ignore`（场景初始化只读一次相机/viewport，后续由 graph-sync effect 接管）。
- **回归修复**：`ProductGallery` 切过滤器重新拉取的行为由测试锁定，effect 恢复 `[open, filter, load]`；`CanvasPark` 的 `overrideVersion`、`ProtectedRoute` 的 `attempt` 仍在 deps 中并显式 `void`，拖拽结束/改密后重新同步不丢。
- **门禁**：`npx tsc -p apps/web/tsconfig.json --noEmit` 通过；`pnpm -C apps/web test` 115 文件 / 2082 测试全过；`pnpm -C apps/web build` 通过（保留既有 >500kB chunk 提示）；`pnpm lint` 0 warnings（仅 2 条 biome 配置 schema info）；`pnpm e2e` 6/6 通过（含新增 viewBox 用例）。

- **提交**：`fix(web): make canvas viewBox responsive and clear lint warnings`。

## 产品定位口径（2026-12-02 澄清）

- 准确定位：**多 Agent 节点的工作流 / 产线编排与执行平台**，不是多智能体自治协作平台。
- 证据：
  - `README.md` 首段自述 “A visual pipeline platform for AI agents — orchestrate LLMs, tools, and quality control into production lines”。
  - `packages/core/src/graph.ts` 的 `NodeKind` 以 `textGen`/`imageGen`/`gate`/`branch`/`map`/`loop`/`parallel`/`fanout`/`select`/`subprocess`/`human` 等图节点为调度单位。
  - `packages/server/src/engine.parallel.test.ts`、`engine.subprocess.test.ts` 覆盖同层并发分支与子流程调用。
  - `apps/web/src/i18n/locales/zh/modals.json` 的 onboarding 文案明确“每个 Agent 是产线上的一个节点，产出物通过管道在节点间流动”。
- 边界：Agent 之间经边与数据流传递结果，没有自由对话、协商、角色记忆或独立 runtime；`parallel` 只表达同层并发，`subprocess` 只引用另一张已保存的图。
- 未决：AW-03「与 zeus / atlas 的画布/编排边界归一」仍为 planned（见 `handoff.md`）；拍板前不应把本产品表述为 Tier 0 的多智能体编排中枢。
