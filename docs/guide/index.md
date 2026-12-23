---
title: pstack 指南
---

# pstack 指南 <Badge type="info" text="docs/guide/README.md" />

> 官方指南的目录页。十页教程，教你用一个目标加一个检查办法来驱动 `/poteto-mode`，而不是一步步指挥 Agent。第一次请按顺序读。

## 导读

这份指南是 pstack 官方写的教程，和 skill 文件不同，它是写给人看的。skill 告诉 Agent 怎么做，指南告诉你怎么用。

整份指南围绕一个习惯展开：**别事事过问**。你只说目标和完成的标准，剩下的交给 [`/poteto-mode`](/entry/poteto-mode) 去挑剧本、调 skill、拿证据。十页的顺序大致就是一个改动的生命周期：安装，分派，读懂代码，设计，实现，验证上线，通宵运行，再到用原则名掌舵和定制。

译文部分里，页面标题就是原文的一级标题，原文的二级标题降为三级，放在“中文译文”下面。读的时候可以配合这几个页面：

- [原则总览](/principles/)：第 8 页“用原则名来掌舵”的展开，每条原则有对照例子。
- [poteto-mode 入口](/entry/poteto-mode)：指南里所有“它会自动做 X”的出处。

关于提示词：指南里的示例提示词都是英文的小写口语，本站在代码块里保留原样，方便你对照原文。实际使用时用中文写也可以，关键不是语言，而是要带上目标和检查办法。比如本页最后那条提示词，用中文写就是：

```text
/poteto-mode 导出任务在重试落在运行中途时会写出重复的行。先复现，再修复并验证。
```

## 中文译文

不再对 Agent 事事过问的时候，pstack 最好用。你说清楚想要什么，以及怎么判断做完了。`/poteto-mode` 会挑剧本，在步骤需要时调用其他 skill，再把证据拿给你看。这份指南用贴近实际的提示词，帮你养成这个习惯。

你会学到这些：

1. [安装 pstack](/guide/01-setup)。装好插件，选好模型。
2. [把工作交给 `/poteto-mode` 分派](/guide/02-poteto-mode)。给它一个目标，看它挑剧本。
3. [先读懂代码](/guide/03-understand)。在改任何东西之前，先做一次只读调查，再用 `/how`、`/why`、`/teach` 和 `/recall`。
4. [设计改动](/guide/04-design)。在代码把形状定死之前，用 `/architect`、`/arena`、`/swarm`、`/interrogate`、原型和计划。
5. [实现并清理改动](/guide/05-build-and-clean)。构建类剧本、`/tdd`、`/unslop` 和 `/no-comments`。
6. [验证并上线](/guide/06-verify-and-ship)。在真实应用上证明行为，用形式化验证覆盖测试很少触及的地方，用 `/benchmark-checklist` 审查数字，然后开一个聚焦的 PR，一路推到合入。
7. [睡觉时让工作接着跑](/guide/07-overnight)。先建立信任再上循环，一份通宵契约，一份你能审计的决策日志，以及让规模超出单个 Agent 的 Projects 和自动化。
8. [用原则名来掌舵](/guide/08-principles)。24 个名字，能在任务中途让 Agent 转向。
9. [改成你自己的](/guide/09-make-it-yours)。你自己的 mode，用 `/correct` 对付反复出现的错误，以及怎么测试一次 skill 改动。
10. [配方与坑](/guide/10-recipes-and-pitfalls)。可以直接复制的提示词，和可以绕开的错误。

第一次按顺序读。之后每一页都可以单独看。

卡住了，或者拿不准该用哪个 skill，就输入 [`/poteto-help`](/skills/poteto-help) 加上你的问题：

```text
/poteto-help which skill should i use to review this branch?
```

它会回答你，给你一段可以发送的提示词，并链接答案出处的 skill 或指南页面。它不会开始干活，因为一次 pstack 运行要花实打实的 token，所以准备好了由你自己发送那段提示词。只有你输入它时，它才会运行。

### 如果只记住一件事 {#if-you-only-remember-one-thing}

用你自己的话，给 Agent 一个目标，再给一个检查它的办法：

```text
/poteto-mode the export writes duplicate rows when a retry lands mid-run. repro first, then fix and verify.
```

你不需要点名剧本，也不需要列出 skill。“repro first”（先复现）加上一个可检查的结果，就是 `/poteto-mode` 需要的全部路由信号。它会匹配到 Bug fix 剧本，把步骤抄进 todo 列表，并在每一步触发时调用合适的 skill。

下一页：[安装 pstack](/guide/01-setup)。

## 英文原文

::: details 展开英文原文（docs/guide/README.md）
<<< @/upstream/docs/guide/README.md{md}
:::
