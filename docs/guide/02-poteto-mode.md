---
title: 把工作交给 poteto-mode 分派
---

# 把工作交给 `/poteto-mode` 分派 <Badge type="info" text="02-poteto-mode.md" />

> 指南第 2 页。`/poteto-mode` 是正门：你给目标，它挑剧本。这一页讲好的提示词带哪五样东西、该省掉什么，以及切换任务、并行、离开时怎么说。

## 导读

这一页是整份指南里最实用的一页，核心是“提示词里放什么”那一节的五样东西：

| 要素 | 作用 | 例子 |
|---|---|---|
| 目标 | 说哪里不对、想要什么 | the csv export drops its last row |
| 完成检查 | 必须能通过、也能失败 | the 60k-row fixture exports every row |
| 想看的证据 | 真实输出，不是“已完成” | show me the row counts before and after |
| 已知信息 | 省 Agent 一次搜索 | failing job id is 4812 |
| 真实约束 | 改变 Agent 的做法 | repro first |

同样重要的是它让你**省掉**的两样：怎么做，以及你对原因的猜测。这和直觉相反，很多人以为提示词写得越细越好。原文的理由是：指定做法会挡住更好的路，过早说出猜测会把搜索范围缩到你指的地方。

**路由是怎么发生的。** `/poteto-mode` 读完 Principles 索引后，按任务类型匹配 22 个剧本之一，把剧本的步骤抄进 todo 列表。几个短语是强路由信号：“repro first” 指向 Bug fix，“don't change any code yet” 指向 Investigation，“new task” 让它丢掉上一个剧本重新匹配。所以这一页最后的坑说：别在提示词里自己排 skill 的顺序，剧本已经排好了。

**三个辅助 skill。** 提示词还没想清楚时，有三个工具帮你在发出之前打磨它：[`/in-your-own-words`](/skills/in-your-own-words) 让 Agent 复述你的目标，误解在写代码之前就暴露；[`/sharpen`](/skills/sharpen) 告诉你一个顶尖专业人士会多要哪些东西，并重写提示词；[`/reframe`](/skills/reframe) 给你一组行话，让你能说出自己说不清的需求。

一个具体例子。你在一个正在做 Feature 的长对话里突然想查一个缓存问题，如果直接问“为什么缓存在登出后还在？”，Agent 很可能把它当成下一个功能步骤，开始改代码。按这一页的写法：

```text
/poteto-mode new task. figure out why the cache entry survives logout. don't change any code yet.
```

“new task” 让它重新匹配剧本，“don't change any code yet” 把它钉在 Investigation 上，交回来的是一份调查结论，不是一个改动。

**值得学的地方**：“说目标，别走过场”背后的设计是职责分离。用户的话负责意图，剧本负责流程和严谨。原文的说法是：你的话承载意图，skill 承载严谨。所以追问可以短到只有 `continue`。

## 中文译文

`/poteto-mode` 是正门。你给它一个目标，它从二十二个剧本里匹配一个，把这个剧本的步骤抄进 todo 列表，再在步骤需要时调用其他 skill。这一页讲好的提示词长什么样，以及你其实只需要写多少。

![一个调度员扳动道岔拉杆，把坐着轨道手摇车的机器人引向亮灯的闸口；头顶的发车牌写着 /poteto-mode，列出 BUG FIX、FEATURE 和 INVESTIGATION。](./images/router.jpg)

### 你的提示词会经历什么 {#what-happens-to-your-prompt}

```mermaid
flowchart TD
    A[你的提示词] --> B[poteto-mode]
    B --> C[读 Principles 一节]
    C --> D{匹配任务}
    D -->|只读的问题| E[Investigation]
    D -->|缺陷| F[Bug fix]
    D -->|新行为| G[Feature]
    D -->|只动结构| H[Refactoring]
    D -->|测出来的慢| I[Perf issue]
    D -->|大块工作或匹配不上| J[figure-it-out]
    E --> K[验证并汇报]
    F --> K
    G --> K
    H --> K
    I --> K
    J --> K
```

图里画的是常见路线。另外还有这些剧本：给一个指标爬坡，诊断运行时症状和抓到的 trace，原型，视觉一致性（visual parity），编写和评测 skill，自主运行，开 PR，盯一个 PR 或 PR 栈直到可以合并，上线一个验证过的 PR 栈，让一条 PR 队列或一个 PR 栈自动驾驶（autopilot），接手会话，安全暂停，多阶段计划，清理 worktree。完整列表见[剧本目录](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/playbooks/)。

### 说目标，别走过场 {#say-the-goal-not-the-ceremony}

你不用写规格说明。说清楚哪里不对、你想要什么，再加上你已经知道、能帮 Agent 省时间的信息：

```text
/poteto-mode users get two notifications after a retry. repro first, then fix and verify.
```

这是一个 Bug fix 提示词。“repro first”（先复现）是真正的约束，不是客气话，剧本会照做。看着 todo 列表填上 Bug fix 的步骤。

### 提示词里放什么 {#what-goes-in-a-prompt}

一个有用的提示词最多带五样东西，每样一句话就够：

- **目标。** 说哪里不对，或者你想要什么。
- **完成检查。** 它必须能通过，也能不通过。“弄得更好一点”和“在上面干一个小时”都不是检查。
- **你想看到的证据。** 要真实的命令输出、流程的录像、存下来的值，或者前后对比的数字。
- **你已经知道的东西。** 一个症状、一个复现步骤、一行日志或一个链接，能省 Agent 一次搜索。
- **真实的约束。** “repro first”（先复现）、“don't change any code yet”（先别改代码）、“zero behavior change”（行为零变化）和“let me review before proceeding”（继续之前让我先看），每一句都会改变 Agent 的做法。

下面这个提示词五样都有：

```text
/poteto-mode the csv export drops its last row since yesterday's deploy. failing job id is 4812. repro first, then fix. done means the 60k-row fixture exports every row. show me the row counts before and after.
```

有两样东西最好别写：

- **怎么做。** 说要达成什么，给 Agent 留出余地，让它找到比你会选的更好的路。一串 skill 列表也一样，下面的坑里会讲。
- **你对原因的猜测，至少一开始别说。** 说出来的猜测，会把搜索范围缩到你指的地方。先让 Agent 复述问题，再说出你的直觉。

遇到嘈杂的报告，比如一长串讨论或一个含糊的 bug，就把复述设为第一步：

```text
/poteto-mode read this thread. restate the underlying issue in your own words, in plain english. don't change any code yet.
```

误解会在复述里暴露出来，那时还没有任何代码。在那里纠正，只花你一条消息，而不是一次错误的修复。如果只要复述、不要剧本，就运行 [`/in-your-own-words`](/skills/in-your-own-words)。它会复述 Agent 认为你的目标是什么，以及你想解决的是什么问题。

拿不准一个提示词瞄得准不准时，发出之前先对它运行 [`/sharpen`](/skills/sharpen)：

```text
/sharpen write a migration guide for the v2 config format.
```

Agent 会告诉你这几件事：一位顶尖的专业人士会做哪些你没要求的事，他们会从哪些最原始的材料入手，会用哪些方法和工具，以及除了你和 Agent 之外，还有什么能证明结果是对的。然后它会重写你的提示词，正好去要这些东西：更深，但不更大。重写后的提示词会要求 Agent 对实验能定下来的选择先做原型，再根据观察结果推荐一个选项，而产品和偏好上的选择留给你。它不做这个任务本身。读一遍重写的版本，然后发出去，比如交给 `/poteto-mode`。

说不清自己要的是什么时，先对你自己的描述和文件运行 [`/reframe`](/skills/reframe)：

```text
/reframe the settings page saves some fields right away and others only on submit, and people lose edits.
```

Agent 会给出 8 到 12 个专业术语，按每个术语会在多大程度上改变你要做的东西来排序。每个术语都附上：它指的是你描述里的哪一部分，一个用了它的真实项目（链接已核实），以及它让你能向 Agent 提出什么要求。它还会从 2 到 3 个相邻领域借来术语，那些领域用别的名字解决过同样的问题，它也会说明每个类比在哪里不成立。然后它用这些新词重写你的描述。把重写的版本发出去，或者再对它运行 `/sharpen`。

### 追问要短 {#follow-up-short}

对话里已经有上下文时，提示词可以缩到几乎什么都没有。下面这些都够用：

```text
/poteto-mode do it
```

```text
continue
```

```text
keep going until done
```

短也够用，是因为剧本承载了结构，而 Custom Mode 让 `/poteto-mode` 每一轮都留在上下文里。[安装 pstack](/guide/01-setup#run-your-first-task) 讲了怎么开启它。你的话承载意图，skill 承载严谨。

### 用“new task”切换任务 {#switch-tasks-with-new-task}

一段长对话会积累上一个任务的上下文。换话题时，明说：

```text
/poteto-mode new task. figure out why the cache entry survives logout. don't change any code yet.
```

“new task”告诉 `/poteto-mode` 重新匹配，而不是接着上一个剧本做。“don't change any code yet”把这一次钉在 Investigation 上。没有这两句话，一个正在做 Feature 的 mode 往往会把你的问题当成下一个功能步骤。

### 给并行工作单独一台机器 {#give-parallel-work-its-own-machine}

如果你在一台电脑上让几个 Agent 同时改一个仓库，它们会争抢工作区、端口和构建产物。最干净的隔离是[云端子代理](https://cursor.com/docs/subagents#cloud-subagents)。每个云端子代理都有自己的虚拟机和分支，可以装依赖、跑你的应用、把结果录成视频，完全不碰你的机器。在任务前输入 `/in-cloud`，或者让父对话把工作交给云端子代理。

工作必须留在本地时，一开始就要求用 worktree：

```text
/poteto-mode new task. branch off <base> in a fresh worktree, then port the parser change there.
```

每个任务都有自己的分支和 worktree，就不会有 Agent 踩到别人的文件。worktree 要占磁盘和机器资源，所以一台笔记本同时只能跑几个。[Opening a PR 剧本](/playbooks/opening-a-pr)做代码改动时本来就在 worktree 里，所以大多数时候，只有某个特定的基准分支或位置很重要时，你才需要说这句。

worktree 会越积越多。磁盘吃紧时，问：

```text
/poteto-mode what's eating my disk? prune the worktrees that are safe to prune.
```

[Worktree cleanup 剧本](/playbooks/worktree-cleanup)会按合并状态、未提交的工作，以及还有哪些对话在用它，给每个 worktree 分类。它只删证据证明可以删的那些；遇到有未提交工作的，会停下来等你决定。

### 让它一直跑 {#leave-it-running}

你要离开时，说清楚“完成”是什么意思，然后就走：

```text
/poteto-mode im stepping away. keep going until the migration check reports zero old callers. log your decisions.
```

留给你以后再审的工作，会交给 [`/figure-it-out`](/skills/figure-it-out) 处理。它会设计这次运行的各个阶段，并维护一份 [`/show-me-your-work`](/skills/show-me-your-work) 决策日志。[睡觉时让工作接着跑](/guide/07-overnight)讲完整的通宵契约。

**坑：** 不要在提示词里列举 skill（“use /architect, then /arena, then /interrogate...”）。剧本已经排好了它们的顺序，手写的顺序通常会打乱或漏掉剧本本来会保留的步骤。只有想推翻某个具体选择时，才点名一个 skill。

完整的路由规则，读 [`poteto-mode`](/entry/poteto-mode) 本身。

下一页：[先读懂代码](/guide/03-understand)。

## 英文原文

::: details 展开英文原文（docs/guide/02-poteto-mode.md）
<<< @/upstream/docs/guide/02-poteto-mode.md{md}
:::
