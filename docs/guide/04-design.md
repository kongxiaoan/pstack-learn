---
title: 设计改动
---

# 写代码之前先设计 <Badge type="info" text="04-design.md" />

> 指南第 4 页。用 `/architect` 定形状，用 `/arena` 多做几版再合成，用 `/swarm` 铺开覆盖，用 `/interrogate` 找对手来攻破，用原型代替争论，最后才写计划。

## 导读

这一页针对两个最常见的设计错误：接受 Agent 的第一个设计，以及打磨一份没被任何代码检验过的计划。pstack 的回答是“用代码做计划”：原型回答悬而未决的问题，README 或教程定下目标，书面计划最后才写。

四个设计类 skill 容易混，可以按“它在解决什么”来区分：

| skill | 解决什么 | 怎么做 |
|---|---|---|
| [`/architect`](/skills/architect) | 类型和边界还没定 | 勾画两种形状，按“状态只有一个所有者、调用方知道得最少”挑一个 |
| [`/arena`](/skills/arena)（擂台） | 一个难的设计只试一次不放心 | 多个子代理做同一份任务说明，另一家厂商的模型做交叉裁判，挑基底、嫁接 |
| [`/swarm`](/skills/swarm)（蜂群） | 要的是覆盖面，不是综合 | 每个 worker 一个切片或一条竞速分支，各自报告 `PASS`/`ISSUES`/`BLOCKED` |
| [`/interrogate`](/skills/interrogate) | 改动做完了，想知道哪里会坏 | 对手在真实代码上跑命令攻破它，只有能复现的发现才算数 |

`/arena` 和 `/swarm` 最容易混。区别在于：`/arena` 给所有人**同一个**任务，最后合成一个结果；`/swarm` 给每个人**不同**的切片，最后汇总一份报告，没有挑基底和嫁接那一套。

**一个反直觉的建议**：别拿 `/interrogate` 去审一份纯文字的计划。因为它只保留被真实运行证明的发现，一份背后没有代码的计划，对手几乎找不到东西可攻破。先用原型把问题定下来，再审造出来的东西。

**“How much design work” 那一节的阶梯最值得收藏。** 大多数改动一样都不需要。只在改动跨函数边界、设计有争议、撤回代价高时，才往上加。而且 `/poteto-mode` 已经按这个阶梯自动加了，你手动点名这些 skill，主要是想要比默认更多或更少的审视。这背后是 [穷尽设计空间](/principles/exhaust-the-design-space) 和 [懒惰协议](/principles/laziness-protocol) 的平衡：没有先例时多做几版，有先例时别折腾。

**迁移时的 “bugs included”** 是这一页里一个很小但很值钱的细节。要求新实现连旧实现的 bug 一起复刻，迁移前后的输出才能逐项对比；顺手修掉的 bug 会让对比失效，你就无法证明迁移本身没出错。

## 中文译文

一个难的设计只试一次，就会锁定模型想到的第一个形状。`/architect` 在实现之前定下类型和边界。`/arena` 对同一份任务说明跑几次尝试，再把最好的部分合起来。`/interrogate` 让其他模型来攻破结果。当工作要的是覆盖面、而不是综合出一个设计时，`/swarm` 会把切片或竞速并行铺开，再汇总它们的结果。

两个最常见的设计错误：接受 Agent 的第一个设计，以及打磨一份没被任何代码检验过的计划。这一页把两个都修掉。你通过代码来做计划。原型回答悬而未决的问题，README 或教程定下目标，书面计划最后才写。

![三个机器人在各自的桌前，分别在 /architect、/arena 和 /interrogate 的牌子下起草相互竞争的桥梁模型；一个拿着写字板的裁判机器人带着怀疑检查它们。](./images/design.jpg)

### 用 `/architect` 定形状 {#settle-the-shape-with-architect}

```text
/architect design the import pipeline before writing any code. i care most about how callers use it.
```

[`/architect`](/skills/architect) 会先追踪这次改动涉及的每一个系统。然后它勾画两种不同的形状，每种都带类型、签名和模块边界，再从中挑一个：每份状态只有一个所有者，每件事只有一种做法，调用方需要知道的东西最少。设计很大或有争议时，它会改跑 `/arena`，而不是自己一个人画。如果你想在写任何代码之前先看到设计，就在提示词里说出来。

代码开始写以后，设计就不再神圣。如果同一个绕路的办法反复出现，`/architect` 会重新设计，而不是在它周围打补丁。

### 用 `/arena` 并行铺开多次尝试 {#fan-out-attempts-with-arena}

```text
/arena take my prompt to the arena verbatim. i want to compare their proposals with yours.
```

[`/arena`](/skills/arena) 是底下那个通用工具。N 个子代理并行处理同一份设计或代码任务说明，各自写进自己的 worktree 或目录。一个只读的裁判，来自另一家模型厂商，按评分标准给每个候选打分。没有其他厂商的模型可用时，协调者会跳过裁判，自己挑基底。协调者会把每个候选从头到尾读完，挑一个当基底，把落选者里最好的想法嫁接进来，再验证结果。

```mermaid
flowchart LR
    A[一个任务] --> B[配置好的评审小组]
    B --> C[候选 1]
    B --> D[候选 2]
    B --> E[候选 N]
    C --> F[交叉裁判]
    D --> F
    E --> F
    F --> G[挑一个基底]
    G --> H[嫁接最好的部分]
    H --> I[验证]
```

评审小组来自你的 [`/setup-pstack`](/skills/setup-pstack) 配置，每个任务都可以单独调整。决定重要时多要几个候选，不重要时少要几个：

```text
/arena this, 5 candidates. the cache key format is expensive to change later.
```

### 用 `/swarm` 覆盖切片和竞速 {#cover-slices-and-races-with-swarm}

```text
/swarm check every package under packages/ against its check.sh. one worker per package. one report.
```

[`/swarm`](/skills/swarm) 把 N 个 worker 铺到相互独立的切片、覆盖矩阵、闯关赛道（gauntlet lane）、探索分区或事先声明的竞速分支上。每个 worker 拿到自己的范围和检查，然后报告 `PASS`、`ISSUES` 或 `BLOCKED`。父会话等所有 worker 结束，交回一份紧凑的报告，列出所有缺口和中途掉队的 worker。

并行能换来覆盖面，或者能让几个独立的检查互相竞速时，用它。`/arena` 给每个 worker 同一份设计或代码任务说明，然后挑基底、嫁接最好的部分。`/swarm` 覆盖各个切片，或者跑一场事先声明了选择规则的竞速。它不走挑基底和嫁接那一套流程。

### 用 `/interrogate` 攻破它 {#break-it-with-interrogate}

```text
/interrogate the whole branch, but skeptically. no nitpicks unless it's an actual bug or regression.
```

[`/interrogate`](/skills/interrogate) 把改动和它的意图交给跑在已配置模型上的对手，每个对手都在真实代码上跑一遍，试着攻破它。不同的对手会找到不同的失败。一条发现只有在重跑它的命令、显示出一个破坏意图的失败时，才会保留下来。报告先列出每条经过验证的发现，以及找到它的对手；再列出每个对手丢掉了哪些发现、为什么丢。它不会应用任何修改。

也读一读 Dropped（被丢弃）列表。你可以推翻它的判定。

### 用原型代替争论 {#prototype-instead-of-debating}

永远不要接受第一个设计。要几个，从你看得见的证据里挑：

```text
/poteto-mode prototype a few options for the new dropdown menu. take screenshots or videos for me to compare.
```

[Prototype 剧本](/playbooks/prototype)在一个草稿目录里做一次性的草图，把各个变体放到同一个切换器后面，逐个操作一遍，再截图或记下耗时。它也适用于行为和算法，不只是 UI。原型就是用代码做计划。它们让 Agent 通过跑东西来回答自己悬而未决的问题，而不是来问你；也给你想不到的选项留出了空间。

同样的思路可以放大到一个真正的设计上。把 `/architect` 和原型搭在一起，并保留一道评审关卡：

```text
/poteto-mode we need rate limiting for external webhooks. /architect it first, and answer open questions with prototypes. let me review before proceeding.
```

别把对手浪费在抽象的计划上。`/interrogate` 会丢掉每一条没有被运行证明的发现，所以一份背后没有代码的计划，几乎没给它们留下可攻破的东西。让原型去把问题定下来，然后评审造出来的东西。

### 共享代码，先写 README {#write-the-readme-first-for-shared-code}

对于会被其他代码使用的包或 API，从用户会读的那份文档开始：

```text
/poteto-mode write a tutorial for how i would use the new config package first. then /teach me why it beats the current one.
```

先写教程，会逼你站到调用方的角度。你向一个假想的用户描述这个 API，再从那里倒推回实现。这份文档也会成为一个具体的目标，Agent 拿它来检查自己的工作。文档本身重要时，点名 [`/technical-writing`](/skills/technical-writing)，这样教程就一直是教程，不会跑偏成参考文档和概念解释的混合体。

### 设计定下来之后再做计划 {#plan-after-the-design-settles}

pstack 故意没有做计划的 skill。你确实想要一份书面计划时，等设计定下来再要：

```text
/poteto-mode turn this design into a plan. small verifiable PRs, each with its own verification steps.
```

[Multi-phase plan 剧本](/playbooks/multi-phase-plan)先用原型定下剩下的悬而未决的问题，再为每个 PR 写一节，每一节都以“这个改动能用”的证据结尾。光是测试套件通过，不算这种证据。计划本身就是交付物。这个剧本不实现计划，只有你说开始，才会开始执行。

做迁移时，在提示词里写明验收标准：

```text
/poteto-mode plan the migration of our ui library to the new styling system. small verifiable PRs, each with visual regression checks. the result must match the original exactly, bugs included.
```

“bugs included”（连 bug 一起）能防止迁移顺手悄悄修掉一些东西，那样新旧输出就没法比较了。跨越很多天的项目，可以把计划暂时提交到仓库里，让其他 Agent 看到还在做的工作。工作合入后，删掉它。

### 一个任务值得多少设计工作？ {#how-much-design-work-does-a-task-deserve}

你可能在想，是不是每个改动都要走这一套。不是。大多数改动一样都不需要。一个粗略的阶梯：

- 一个小的、已经做完、你心里没底的改动，只需要 `/interrogate`。
- 一个跨越函数边界或转移所有权的改动，值得用 `/architect`；设计很大或有争议时，它会顺带用上 `/arena`。
- 一个独立的决定，多次独立尝试会有帮助的，比如命名、格式或算法，直接用 `/arena`。
- 一个覆盖矩阵、一组并行检查，或一场声明了竞速分支的竞速，用 `/swarm`。
- 一个跑一下就能回答的悬而未决的问题，比如布局、耗时或某种做法，做原型，不要争论。
- 一个有争议、撤回代价又高的设计，先用 `/architect`，上线前再用 `/interrogate`。
- 跨越几个 PR 的工作，要一份计划，在设计定下来之后写。

`/poteto-mode` 已经在用这个阶梯了。跨边界的工作会自己触发 `/architect`，所以你直接用这些 skill，主要是在想要比默认更多或更少的审视时。

下一页：[实现并清理改动](/guide/05-build-and-clean)。

## 英文原文

::: details 展开英文原文（docs/guide/04-design.md）
<<< @/upstream/docs/guide/04-design.md{md}
:::
