---
title: 用原则名引导
---

# 用原则名引导代理 <Badge type="info" text="Steer with principle names" />

> 指南第 8 章：24 条原则不用你去调用，记住它们的名字，在代理跑偏时用一句话把它拉回来。

## 导读

pstack 里有 24 条原则，每条都是一个独立的 skill。`/poteto-mode` 在每个多步骤任务开始时都会读它们的索引，所以代理“已经知道”每条规则的全文。这一章教的是操作者这一侧的用法：你不需要复述规则，只要说出名字，比如 "apply prove it works"，就能比一段长指令更准确地纠偏。

本章有两部分：

- **实际怎么引导**：三个场景（代理想往旧适配器上再叠一个、构建通过就说成功、两个并行尝试要写同一个分支），各配一句纠偏提示词。还有一条检验方法：代理引用了原则，就必须说出它改变了哪个决定，否则只是念了名字。
- **24 条速览**：按核心、架构、验证、下派、元原则五组，每条一句话。站内每条原则都有单独的页面，总览见 [原则总览](/principles/)。

读完你应该会：在代理偏离方向时，叫出对应的原则名；判断代理是真用了一条原则，还是只在回复里挂了个名字。

下面译文里，原则名保留英文，括号里给中文意思。原因是你在提示词里引导代理时，用的就是这些英文名。

## 中文译文

pstack 把 24 条原则各自做成了一个 skill。`/poteto-mode` 在每个多步骤任务开始时读它们的索引，应用任务触发到的那些，并在回复里点名每一条用上的原则，以及它改变了哪个决定。

原则不需要你去调用。你用它们的名字来引导。每个名字都指向一条代理已经读过的完整规则，所以一句话就能把工作拉回正轨，比一大段指令还准。

### 实际怎么引导 {#steering-in-practice}

假设代理正准备在已有的三个适配器上再硬加一个新的：

```text
use subtract before you add. delete the obsolete adapters first, then design what's left.
```

假设它因为构建通过就宣称成功：

```text
apply prove it works. run the real import flow and show me the written records.
```

假设两个并行尝试正要写同一个分支：

```text
separate before serializing shared state. give each attempt its own worktree, no locks.
```

每句话之所以管用，是因为背后的规则很具体。代理仍然要在回复里说明这条规则改变了哪个决定。引用了原则却说不出背后改了哪个决定，说明代理只是念了规则的名字，并没有真的用上。

### 24 条原则速览 {#the-24-briefly}

核心原则决定做多少，以及什么时候重新思考设计：

- [Laziness Protocol](/principles/laziness-protocol)（懒惰协议）：优先删除，优先选能解决问题的最小改动。
- [Foundational Thinking](/principles/foundational-thinking)（地基思维）：写逻辑之前，先选定核心数据结构。
- [Redesign from First Principles](/principles/redesign-from-first-principles)（从第一性原理重新设计）：整合一个新需求时，要像它从第一天起就在那里一样。
- [Attack the Premise](/principles/attack-the-premise)（质疑前提）：两次或更多修复都失败时，写下它们共有的那个前提，在下一次修复之前直接检验它。
- [Subtract Before You Add](/principles/subtract-before-you-add)（先减后加）：在旧东西上继续建之前，先把冗余删掉。
- [Minimize Reader Load](/principles/minimize-reader-load)（减轻读者负担）：把读者必须记在脑子里的层次和隐藏状态压平。
- [Outcome-Oriented Execution](/principles/outcome-oriented-execution)（面向终态执行）：重写时直接收敛到目标设计，不去保留用完就扔的兼容中间态。
- [Experience First](/principles/experience-first)（体验优先）：用户得到的结果和实现上的方便冲突时，选前者。
- [Exhaust the Design Space](/principles/exhaust-the-design-space)（穷尽设计空间）：没有先例可循时，做两三个相互竞争的原型。
- [Build the Lever](/principles/build-the-lever)（造杠杆）：写出能完成或证明这项工作的脚本，让评审者能重跑。代理反复手工做同一件事时，让它写出它希望自己手里有的那个工具或 skill。如果一个步骤能用脚本每次都以同样的方式完成，就用脚本，把代理留给需要判断的事。

架构原则决定状态、校验和兼容性放在哪里：

- [Model the Domain](/principles/model-the-domain)（为领域建模）：把反复出现的规则编码进一个结构，而不是散落成各处的条件判断。
- [Boundary Discipline](/principles/boundary-discipline)（边界纪律）：在边界上校验，内部信任类型。
- [Type System Discipline](/principles/type-system-discipline)（类型系统纪律）：让非法状态无法表示。
- [Make Operations Idempotent](/principles/make-operations-idempotent)（让操作幂等）：让重试收敛到同一个最终状态。
- [Migrate Callers Then Delete Legacy APIs](/principles/migrate-callers-then-delete-legacy-apis)（先迁调用方，再删旧 API）：迁移和删除在同一波里做完。
- [Separate Before Serializing Shared State](/principles/separate-before-serializing-shared-state)（先拆开，再串行化共享状态）：先去掉共享，再考虑加协调。

验证原则定义什么算证明：

- [Prove It Works](/principles/prove-it-works)（证明它能用）：验证真实产物，而不是替代品。
- [Fix Root Causes](/principles/fix-root-causes)（修根因）：改代码之前，先复现，再追到根因。
- [Sequence Work into Verifiable Units](/principles/sequence-verifiable-units)（把工作排成可验证的单元）：每个小单元都以一次检查收尾，然后才开始下一个。
- [Test Behavior, Not Implementation](/principles/test-behavior-not-implementation)（测行为，不测实现）：断言代码的使用者能观察到的东西。这样行为坏了，测试会失败；内部实现变了，测试照样通过。
- [Explain the Number](/principles/explain-the-number)（解释这个数字）：在任何人相信或报告一个测出来的数字之前，说出是什么限制了它，并排除它其实测的是别的东西。[`/benchmark-checklist`](/skills/benchmark-checklist) 把它变成七个问题，要你用真实运行来回答。

下派原则让并行工作不乱套：

- [Guard the Context Window](/principles/guard-the-context-window)（守住上下文窗口）：大量阅读交给子代理去做，主对话里只留结论。
- [Never Block on the Human](/principles/never-block-on-the-human)（别干等人）：可撤回的工作就先做下去，然后把结果摆出来。

还有一条元原则：

- [Encode Lessons in Structure](/principles/encode-lessons-in-structure)（把教训写进结构）：同一条建议说过两次，就把它变成 lint、检查或脚本。[`/correct`](/skills/correct) 把它用到整个仓库上，见[改成你自己的](/guide/09-make-it-yours#fix-the-environment-with-correct)。

不用背这份清单。现在扫一眼，等你发现代理在做某件事、而这里某个名字本来可以拦住它时，再回来看。这套词汇就是这么记住的。

下一章：[改成你自己的](/guide/09-make-it-yours)。

## 英文原文

::: details 展开英文原文（docs/guide/08-principles.md）
<<< @/upstream/docs/guide/08-principles.md{md}
:::
