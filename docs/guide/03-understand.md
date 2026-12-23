---
title: 先读懂代码
---

# 改代码之前，先读懂它 <Badge type="info" text="03-understand.md" />

> 指南第 3 页。动手之前，用一次只读调查和 `/how`、`/why`、`/teach`、`/recall` 四个 skill 把上下文补齐，并让 Agent 用你能核对的话讲清楚。

## 导读

原文开头给了一个很好的分类：Agent 失败通常有两种，一是误解了你要什么，二是缺少把活干对的上下文。上一页解决第一种，这一页解决第二种。

四个 skill 的分工可以这样记：

| skill | 回答的问题 | 依据 |
|---|---|---|
| [`/how`](/skills/how) | 代码现在怎么运作 | 代码本身 |
| [`/why`](/skills/why) | 代码为什么长这样 | 提交、PR 讨论等历史记录 |
| [`/teach`](/skills/teach) | 让我真正弄懂 | 组合 `/how` 和 `/why`，一步步配图讲 |
| [`/recall`](/skills/recall) | 我之前做到哪了 | 你自己最近的对话和共享记录 |

再加上两个剧本：原因不明时用 [Investigation 剧本](/playbooks/investigation)（触发词是 “don't change any code yet”），接手别人做到一半的分支时用 [Session pickup 剧本](/playbooks/session-pickup)。

**为什么值得先花这一步。** 这一页的坑说得很清楚：没有先把代码追清楚就开始改的 Agent，往往会在第一个看起来说得通的地方修掉症状。这正是 [修根因](/principles/fix-root-causes) 要防的事。先跑一次 `/how`，比之后修第二个 bug 便宜。

**一个可以直接借用的技巧**：让 Agent 去说服你。比如 `/teach me how this PR changes retries. convince me it fixes the cause and not the symptom.` 这样得到的不是一次代码导览，而是一个你可以逐条检验的论证。对 Agent 自己写的代码也一样好用：“为什么这样实现，而不是用队列？你放弃了什么？”Agent 必须回到代码里找证据，而不是凭印象说。

**`/why` 的诚实设计也值得学**：它把作者写下的话、Agent 自己的推断、记录里查不到的东西分开标注。“没人写下原因”本身也是一个答案。

## 中文译文

改自己没读懂的代码，隐蔽的回归就是这么上线的。对 Agent 是这样，对你也一样。Agent 失败通常有两种：要么误解了你要什么，要么缺少把活干对的上下文。[提示词里放什么](/guide/02-poteto-mode#what-goes-in-a-prompt)处理第一种。这一页处理第二种。

pstack 给你四个入口。`/how` 解释代码现在做什么。`/why` 挖出它为什么长成这样。`/teach` 把两者揉成一份解释。`/recall` 帮你重建自己最近在某个话题上的上下文。每一个也都会让 Agent 用你能核对的话把自己讲清楚。一个可能比你更懂这段代码的 Agent，你就是这样监督它的。

![一位侦探拿着放大镜研究一张机器蓝图，机器人在一旁取来案卷；她身后的证据板把 /how 和 /why 下面的线索连在一起。](./images/understanding.jpg)

### 先做一次只读调查 {#start-with-a-read-only-investigation}

原因不清楚时，要的是发现，不是修复：

```text
/poteto-mode investigate why background jobs time out every few hours. give me what we know, what data you used, and your best hypotheses. don't change any code yet.
```

“don't change any code yet”（先别改代码）会把它路由到 [Investigation 剧本](/playbooks/investigation)。剧本会追踪代码，遇到关于动机的问题就加上 `/why`，最后交回一份带引用的解释。如果是要在几个选项里做选择，它会给出一个推荐，附一张取舍表。要求它说明“what data you used”（用了哪些数据），是让 Agent 把证据和猜测分开。如果调查结果指向一个修复，就把修复当作一个新任务来开。

### 用 `/how` 追踪行为 {#trace-behavior-with-how}

```text
/how do we dedupe notifications? is there an n+1 when we look up subscribers?
```

问你真正想问的问题。[`/how`](/skills/how) 会读代码，按资深工程师带你上手这个子系统的水准来回答：运行时流程、关键类型、不显而易见的部分。它会启动一个只读子代理，由它去探索代码、写出解释。

### 用 `/why` 挖历史 {#dig-up-history-with-why}

```text
/why was the retry limit set to five? does the reason still hold?
```

[`/why`](/skills/why) 依据记录来回答，不依据代码。它会读引入这段代码的提交和 PR 讨论，以及之后每一次改动的提交和讨论；这条线索太少时，再去看别的来源。答案会引用作者写下的话，把 Agent 自己的推断标明为推断，并说明记录回答不了什么，因为“没人写下原因”本身也是一个答案。

两者很自然地能组合起来。怀疑历史能解释眼前这团乱麻时，`do why first then how` 是个好提示词。

### 用 `/teach` 真正弄懂 {#actually-understand-it-with-teach}

```text
/teach me how this PR changes retries. convince me it fixes the cause and not the symptom.
```

[`/teach`](/skills/teach) 用在摘要不够的时候。它会运行 `/how` 和 `/why`（改动小的时候，可能只运行其中一个），再把发现织成一份平实的解释，一张图接一张图地往上搭。“convince me”（说服我）这种问法值得反复用。它把解释变成一个你能检验的论证，而不是一次参观。

它对 Agent 自己的选择也管用：

```text
/teach me why you implemented it this way and not with a queue. what did you trade off, and why?
```

教别人，对 Agent 和对你一样有帮助。一个必须解释自己工作的 Agent，得去读代码，给每个说法配上证据，而不是自信地说完就往下走。

### 用 `/recall` 找回你自己的上下文 {#rebuild-your-own-context-with-recall}

```text
/recall catch me up on the export work from last week
```

[`/recall`](/skills/recall) 会翻你自己最近的对话，加上共享的记录（issue、以前的修复、仍在触发的错误），交回一份简报：事情进展到哪了，接下来做什么。你的旧对话里有新 Agent 没有的上下文，所以在一个老话题上开始新工作时，先把它加载进来，再交给它新的输入：

```text
/recall my work on the virtualized list from yesterday, then read this bug report.
```

如果你想恢复某一个具体的对话，那是下面的 Session pickup 剧本，不是 `/recall`。

### 用 Session pickup 接手之前的工作 {#take-over-prior-work-with-session-pickup}

另一个 Agent（或者上周的你）把一个分支做到一半就留下了：

```text
/poteto-mode take over this branch. read the decision log, figure out what's done, and continue from there. don't redo finished work.
```

[Session pickup 剧本](/playbooks/session-pickup)把之前留下的记录当作权威。它会重建分支的状态和做过的决定，指出从哪里接着做，并对照最初的目标去验证继承下来的结论，而不是从头重新推导一切。

**坑：** 别因为“Agent 反正会读代码”就跳过这一页的 skill。没有先把代码追清楚、建立起模型就开始改的 Agent，往往会在第一个看起来说得通的地方修掉症状。先跑 `/how`，比之后修第二个 bug 便宜。

下一页：[设计改动](/guide/04-design)。

## 英文原文

::: details 展开英文原文（docs/guide/03-understand.md）
<<< @/upstream/docs/guide/03-understand.md{md}
:::
