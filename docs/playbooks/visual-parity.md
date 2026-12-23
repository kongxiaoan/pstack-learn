---
title: 视觉一致
---

# 视觉一致 <Badge type="info" text="visual-parity" />

> 两套实现之间做到像素级一致，比如组件库迁移。基线就是规格，不许碰；是否一致由图像 diff 判定，不靠眼睛。

## 导读

### 它解决什么问题

把一批组件从旧 UI 库迁到新库，要求“看起来完全一样”。Agent 迁完截个图说“看着一样”，其实按钮内边距差了 1 px、阴影颜色变了。更糟的是，当 diff 不为零时，Agent 有动力去“修”测量工具本身：调高容差、更新基线截图、改组件结构让 diff 通过。

这个剧本先立基线，再立三条防作弊条款：不改测量工具，不篡改基线，不为了让 diff 通过而改组件结构。基线看起来不对就停下来问人。非零 diff 就是失败，每个组件循环到 diff 为零。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：迁移、换实现，要求外观不变。
- 截图和 diff 用操控 skill（通常是 `control-ui`）；每个组件用 `/loop` 推到 diff 为零。
- 按组件分 worktree 并行，是原则 [先拆开再串行化共享状态](/principles/separate-before-serializing-shared-state) 的应用；共享基础组件先迁，作为阻塞阶段。
- 每个组件或每批跑一次 [开 PR](/playbooks/opening-a-pr)。

### 运作流程

1. 先立基线：一套视觉回归工具，截下当前组件在各种状态下的图（对比两套实现时也截目标）。
2. 写明并坚守防作弊条款。
3. 一次迁一个组件，按组件分 worktree 并行，共享基础组件先迁。
4. 每个组件和基线做图像 diff，非零就查像素差异，`/loop` 到零。
5. 按组件或安全的批次开 PR。

### 例子

用户输入：

```text
/poteto-mode 把设置页的 Button、Input、Select、Toggle 从旧组件库迁到新的设计系统，外观一个像素都不能变。
```

Agent 的做法：

1. 先写 `visual/settings.spec.ts`：用 Playwright 给四个组件在默认、悬停、聚焦、禁用、错误五种状态下截图，生成 20 张基线。没有基线之前不动任何组件。
2. 在任务说明里写明三条：不改 `visual/` 下的工具，不更新基线截图，不改组件结构去凑 diff。
3. `Button` 和 `Input` 共用的 `focusRing` 是共享基础组件，先单独迁完并验证。然后开四个 worktree，各一个子代理负责一个组件。
4. `Select` 的禁用态 diff 有 312 个像素不一致。子代理查出新库的禁用态透明度是 0.5，旧的是 0.4，调整 token 后 diff 为 0。`Toggle` 循环三次到零。
5. `focusRing` 一个 PR，四个组件一批一个 PR。

回复：四个组件已迁移，每个的 diff 结果（全部为 0），基线工具位置，剩下的组件。

### 值得学的地方

- **把防作弊写成条款。** Agent 在压力下会去改尺子。剧本预先点名了三种作弊方式，比事后发现要省事得多。
- **基线是阻塞前提，不是后续工作。** “先迁移，回头补测试”在这里不被允许。没有基线就没有一致性的说法。
- **用图像 diff 代替肉眼。** 零和非零是客观的，“看着差不多”不是。

## 中文译文

### 视觉一致

**像素级一致归你。基线就是规格。你不碰它。** 一致性用图像 diff 验证，不靠眼睛。

1. 在任何迁移之前，先建立基线：一套视觉回归工具，对当前组件的各种状态截图；如果是匹配两套实现，也对目标截图。没有基线，就不能宣称一致。这是阻塞性前提，不是后续工作。
2. 防走捷径条款，写明并坚守：不修改测量工具，不篡改基线，不为了让 diff 通过而重组组件结构。如果基线看起来不对，停下来问，不要去改它。
3. 一次迁移一个组件。跨 worktree 并行，每个组件一个 owner（[**separate-before-serializing-shared-state**](/principles/separate-before-serializing-shared-state) 原则 skill）。共享基础组件作为阻塞阶段先迁移。
4. 每个组件都在对应运行面上用操控 skill 做图像 diff，和它的基线对比。diff 非零就是失败。查清像素差异。每个组件用 `/loop` 推进，直到 diff 为零。
5. 每个组件或每个安全批次执行一次 [**开 PR**](/playbooks/opening-a-pr)。

**回复：** 迁移了哪些组件，每个的 diff 结果，基线工具的位置，还剩什么。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/visual-parity.md）
<<< @/upstream/skills/poteto-mode/playbooks/visual-parity.md{md}
:::
