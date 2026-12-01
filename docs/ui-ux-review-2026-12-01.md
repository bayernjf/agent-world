# agent-world UI/UX 评审（2026-12-01）

> 范围：`apps/web/src` 的 React 应用壳、画布工作区、Settings/确认弹窗、Toast 与命令面板。
> 方法：`ui-ux-pro-max`（Accessibility / Touch / Layout / Navigation 检查表）、`redesign-existing-projects`（现有产品视觉审计）、`design-system`（令牌与状态规范）。
> 边界：静态源码审计，未启动服务做浏览器截图或运行时交互走查；结论以源码证据为准，最终关闭项需在真实运行环境复核。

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
