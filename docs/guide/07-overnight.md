---
title: 过夜运行
---

# 睡觉时让工作继续跑 <Badge type="info" text="Run work while you sleep" />

> 指南第 7 章：在什么前提下可以放代理整夜自己干，交接时写什么，早上怎么审。

## 导读

作者把这一章称为前面所有内容的“回报”。前六章教你让代理能自己验证工作；有了这个前提，才谈得上离开电脑让它跑一整夜。本章的核心观点是：让过夜运行安全的不是期望，而是三样具体的东西：可检查的完成条件、隔离的 worktree 或云端代理、一份早上能审的决策日志。

本章的脉络：

1. **先赢得信任**：四条前提全部满足之前，不要让循环自主运行。
2. **过夜契约**：一段四行的提示词，逐句拆解每一句在防什么问题（不再提问、可检查的完成条件、隔离、预先授权、逃生口）。要停下时，[Pause safely](/playbooks/pause-safely) 剧本负责安全收尾。
3. **早上审计**：[`/show-me-your-work`](/skills/show-me-your-work) 记下的 TSV 决策日志，加上另一个模型家族的评审者给出的 Attention 小节；只想看状态就用 [`/ketchup`](/skills/ketchup)。
4. **放大规模**：一队 PR 用 [Autopilot-full](/playbooks/autopilot-full) 或 [Autopilot-stack](/playbooks/autopilot-stack)；一整个项目群交给 [`/figure-it-out`](/skills/figure-it-out)；多个 Cursor Project 并行时，每个子代理先读 [`worker.md`](/agents/worker)。
5. **让循环自己启动**：定时或事件驱动的自动化流水线，以 pstack 自带的 [benny 自动化包](/benny/) 为例。

读完你应该会：判断一个任务能不能放过夜；写出一份带完成条件和逃生口的过夜交接；第二天早上用十分钟审完一整夜的决策，而不是重读全部记录。

## 中文译文

前面所有内容，到这里开始有回报。一个你信得过、能自己验证工作的代理，才是你能放它单独去啃难题的代理。让这件事安全的不是期望，而是三样东西：一个可检查的完成条件，一个隔离的 worktree 或云端代理，以及一份你早上起来审计的决策日志。

![她在门口挥手道晚安，机器人们让工厂继续运转，其中一个在 BUILD LOOP ACTIVE 标牌下更新 DECISION LOG 看板。](./images/overnight.jpg)

### 先赢得信任，再上循环 {#earn-the-trust-before-the-loop}

一个你不信任的循环，只会更快地产出没检查过的活，而且每迭代一轮，烂摊子就滚大一圈。放它跑之前，先确认它配得上：

- 你亲手做过一次这个任务，或者看代理做过一次，所以你知道好结果长什么样。
- 代理手里有你自己会用的工具和信号：验证 skill、profiler、日志。
- 每个阶段都会证明自己的工作，并且在工作没达到验收标准时能叫停整条线。
- 你读过几份对话记录（transcript），把反复出现的失败变成了工具、skill 或检查。

四条全部满足之后，才让循环自主运行。在那之前，你在旁边看着它跑。

### 过夜契约 {#the-overnight-contract}

一份好的交接包含目标、完成条件、权限和一个逃生口。不需要写很长：

```text
/poteto-mode im going to bed. migrate every caller to the new parser in a fresh worktree off <base>.
done means zero old callers, all parser fixtures pass, old api deleted.
keep a decision log. don't ask me before committing.
/loop until done. if you're truly stuck after a few hours, stop and write up why.
```

逐句看看每一句给你换来了什么：

- "im going to bed" 是一个会话级覆盖指令（session override）。代理不再提问，一直做下去。
- "done means..." 把目标变成每轮迭代都能跑的检查。
- "fresh worktree off `<base>`" 让这次运行不会和你开着的其他东西撞车。
- "don't ask me before committing" 提前回答了代理本来会卡住等你的那个权限问题。
- `/loop` 是 Cursor 内置的唤醒机制，不是 pstack 的 skill。[Autonomous run 剧本](/playbooks/autonomous-run)用它在事件触发或定时心跳时重新检查完成条件。
- 逃生口让它在真走进死胡同时停下来，写明原因。这比花八个小时“创造性地重新解读目标”强。

因为你会离开一阵再回来审这些工作，`/poteto-mode` 会把它交给 [`/figure-it-out`](/skills/figure-it-out)。它会在写任何代码之前先设计这次运行的各个阶段，并把决策日志接进去。

想主动停下一次运行，就告诉代理暂停，或者告诉它你要下线了、要重启 Cursor。[Pause safely 剧本](/playbooks/pause-safely)会把当前步骤做完或者退回去，提交一个进行中（work-in-progress）的检查点，并写一份恢复说明。新开的对话会通过 Session pickup 剧本从这份说明接着干。说 "keep going" 永远不会触发暂停。

### 循环整夜在做什么 {#what-the-loop-does-all-night}

```mermaid
flowchart TD
    A[检查完成条件] --> B[做最小的、有理由的改动]
    B --> C[对照真实产物验证]
    C --> D{有进展？}
    D -->|有| E[提交]
    D -->|没有| F[丢弃]
    E --> G[记一行决策日志]
    F --> G
    G --> A
```

每轮迭代：一个改动，一次检查，一行日志。没帮上忙的改动会被丢掉，不会留着顺带上车。进入平台期意味着换方向，而不是停下；完成条件也绝不会被悄悄放宽，好宣布胜利。

### 早上的审计 {#the-morning-audit}

[`/show-me-your-work`](/skills/show-me-your-work) 让这次运行变得可审。每一行记录时间、阶段、决策、理由、证据指针和结果，存在一个 TSV 文件 `decisions.tsv` 里（如果多次运行共用一个目录，就是 `.audit/<task-slug>.tsv`）。它默认只留在本地。如果这项工作的野心够大，评审者需要这份轨迹才能信任结果，就把它提交上去。

回来之后，让它以评审的形式交代这次运行：

```text
/show-me-your-work catch me up on what you did last night
```

skill 交回摘要之前，会启动一个来自不同模型家族的评审者，去读这份轨迹和对话记录。回复的最后有一个 Attention 小节，列出值得你仔细看的地方。先读这一节，再读它指向的那几行日志。你审计的是决策，不是把整晚重读一遍。

如果只想快速看状态，不想审计，就在跑这项工作的那个对话里运行 [`/ketchup`](/skills/ketchup)。它只读不改，用大白话告诉你自你上一条消息以来变了什么，并附上工作中产出的截图和小图。然后它列出每个等你拍板的事，比如一次合并、一次审批、在几个方案里选一个，每项附上它的推荐、证据和风险，让你光看回复就能做决定。

### 一晚上要跑的是一个队列，而不是一个任务 {#when-the-night-holds-a-queue-not-a-task}

上面那份契约是把一个任务推到一个完成条件。有些晚上要跑的更多：一队互相独立的改动，或者一整个项目群（program）。两个剧本加一个 skill，把同一套信任机制放大。

[Autopilot-full](/playbooks/autopilot-full) 把一队独立的 PR 一直跑到合入。每个 PR 有一个负责人代理（owner agent），从构建一路管到合并，而且任何负责人都不能凭自己的结论合并。一群新的验证者会检查负责人交出的 code-ready head 提交。之后的 rebase 或小修，只派一个新的验证者；只有新行为或者一大块新 diff，才会再叫上整个蜂群。只有对最终要合并的那个补丁给出干净的结论，才算批准合并：

```text
/poteto-mode full autopilot on this queue. each item is independent. i want them merged by morning.
```

[Autopilot-stack](/playbooks/autopilot-stack) 就是去掉了合并的 Autopilot-full。你醒来会看到一批验证过的 PR，每个都带着结论，由你自己审、自己合。一个 PR 只会叠在它所依赖的 PR 上。如果你想在任何东西合并之前亲自看一眼，就选它，不选 Autopilot-full：

```text
/poteto-mode autopilot these five changes, but don't merge. i'll land them in the morning.
```

一整个项目群，比如横跨很多包的迁移，没有专属的剧本。`/poteto-mode` 会把大型或横切（cross-cutting）的工作交给 [`/figure-it-out`](/skills/figure-it-out)，由它为这件事设计一次严谨的运行：

```text
/poteto-mode migrate every package to the new store. own it until each one is converted and merged. i'll check in twice a day.
```

### 并行跑多个 Project {#run-many-projects-in-parallel}

一个 [Cursor Project](https://cursor.com/blog/projects) 给一个协调者代理（coordinator）一条持久的对话线程。协调者不写代码。它指挥子代理，子代理默认在云端运行，所以你合上笔记本，工作也会继续。给协调者的提示词以 `/poteto-mode` 开头，它启动的子代理就会照着剧本走。它启动的每个代理都会先读 [`worker.md`](/agents/worker)，所以 worker（干活的代理）会守住启动指令里的验收标准，能撤回的决定自己拍板而不来问你，并开出 ready 状态、可以直接评审的 PR。

几个有帮助的习惯：

- 每一块工作单独开一个 Project，比如一个功能、一次迁移、一轮性能优化、一次技术债清理。几个 Project 可以同时跑。
- 把相关的对话拖进 Project，已经结束的也算。它们会成为 Project 里每个代理的上下文。
- 每个 PR 合并之前都配一次验证蜂群，让 Autopilot-stack 或 Autopilot-full 来推进队列。
- 要求协调者给出有数据支撑的计划，并让它先用原型回答开放问题，再来问你。

一条提示词就能撑起一整个 Project，从调研到执行：

```text
/poteto-mode refactor this repo so its architecture is more agent friendly. use /correct and /architect on past commits and review comments to find the mistakes agents make most here. use /recall for context from past chats. answer open questions with prototypes instead of asking me. come back with a plan backed by real data. once i approve it, run it with autopilot-stack or autopilot-full, and ask me which.
```

### 让循环自己启动 {#let-loops-start-themselves}

上面每个循环都还要等你来启动。定时或事件驱动的自动化，把这一步也省掉了。软件维护可以拆成几个很适合这么做的阶段：分诊报告，复现，修复，验证修复。有两条规则让这样一条流水线值得信任：

- 每个阶段都能叫停整条线。分诊可以判定报告说的是预期行为，复现可以复现不出来，修复者可以判断改动风险太大。这些结果都有用，因为它们把坏活挡在下一阶段之外；到了下一阶段，撤销的代价更高。
- 每个阶段都交出证据。复现阶段附上坏掉状态的截图和录屏，修复阶段附上修复前后的证明。这样人在读任何一行代码之前，就能先确认代理修对了东西。

pstack 把这套做法做成了一个默认不启用的[自动化包](/benny/)，用来处理 Slack 里的问题报告。一个自动化负责分诊每份报告。另一个复现已确认的 bug，并可能准备一个小的草稿修复。让一个代理去读它的 [`FOR_AGENTS.md`](https://github.com/cursor/plugins/blob/main/pstack/automations/benny/FOR_AGENTS.md)，告诉它目标仓库，就能装好。

**踩坑提醒：** 时长不是完成条件。"work on this for 4 hours" 没给代理任何可检查的东西，你醒来看到的会是四个小时的忙活，而不是一个结果。给 `/loop` 一个能判定通过或失败的条件。

下一章：[用原则名引导代理](/guide/08-principles)。

## 英文原文

::: details 展开英文原文（docs/guide/07-overnight.md）
<<< @/upstream/docs/guide/07-overnight.md{md}
:::
