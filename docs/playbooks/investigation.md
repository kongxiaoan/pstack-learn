---
title: 调查
---

# 调查 <Badge type="info" text="investigation" />

> 只读的提问：X 是怎么工作的，Y 为什么这样设计，我们确定吗。产出是带引用的解释或建议，不改代码。

## 导读

### 它解决什么问题

用户问“这个模块是怎么工作的”，Agent 很容易顺手开始改代码，或者开一个 PR，或者给一个没有出处的笼统回答。这个剧本把边界划死：调查是只读的。交付物是一份能核对的解释，每个结论指向具体代码位置；如果用户是在两种做法之间做决定，就交一张权衡表和一个明确的建议。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：用户在问问题，不是要改东西。
- 问“为什么当初这么做”时，调用 [`why`](/skills/why) skill 查历史。
- 回复要过一遍 [`unslop`](/skills/unslop)，去掉 AI 腔。
- 这是少数**不**跑 [开 PR](/playbooks/opening-a-pr) 的剧本之一。调查完要动代码，就交还给用户，重新路由到 [修 bug](/playbooks/bug-fix) 或 [新功能](/playbooks/feature)。

### 运作流程

1. 追踪问题涉及的代码；动机类问题再走 `why`。
2. 吞吐检查点只写一行：`throughput checkpoint: n/a, read-only investigation`。
3. 按“概览 / 关键概念 / 运作方式 / 代码位置 / 坑”五段输出；如果是选型问题，给权衡表加建议。
4. 用 `unslop` 处理回复。

### 例子

用户输入：

```text
/poteto-mode 我们的 job 队列为什么要自己实现重试，而不是用 BullMQ 自带的？现在换成自带的安全吗？
```

Agent 的做法：

1. 追踪 `queue/retry.ts` 和调用它的三个 worker；用 `why` 查 `retry.ts` 的提交历史，找到当初引入它的 PR 和关联 issue：BullMQ 自带重试在进程崩溃时会丢失退避状态，而这里的重试状态存在 Postgres 里。
2. todo 里写一行 `throughput checkpoint: n/a, read-only investigation`。
3. 输出：概览（自研重试存在的原因）、关键概念（退避状态持久化、幂等键）、运作方式（失败 → 写 `job_attempts` 表 → 定时器重新入队）、代码位置（带文件和行号）、坑（`payment` worker 依赖 `job_attempts` 做对账）。最后给一张表比较“保持现状 / 换成自带重试 / 自带重试 + 外部持久化”，建议是不换，理由是对账逻辑依赖这张表。
4. 用 `unslop` 改写回复。

用户问的是“安全吗”，Agent 按自主原则给出真实判断：不安全，并说出原因，而不是附和“可以试试”。

### 值得学的地方

- **把“只读”写成规则。** 没有 PR、没有盯 PR、没有 `architect`。剧本明确禁止了 Agent 最想顺手做的事。
- **固定输出骨架。** 五个小标题让回答可以被扫读，也逼着 Agent 把“代码在哪”和“有什么坑”写出来。
- **“我们确定吗”类问题要给真实判断。** 前提错了就直接反驳，这与 poteto-mode 的“No 也是一个合格的答案”一脉相承。

## 中文译文

### 调查

**答案归你。你负责规划、路由、撰写。**

调查类请求是只读的。产出是带引用的解释或一条建议，不是代码改动。

1. 追踪问题涉及的代码。动机类问题，再走一遍 [**why**](/skills/why) skill。
2. 吞吐检查点只写一行：`throughput checkpoint: n/a, read-only investigation`。
3. 产出结果（概览 / 关键概念 / 运作方式 / 代码位置 / 坑，即 Overview / Key Concepts / How It Works / Where Things Live / Gotchas）。如果请求是在几种方案之间做决定，就给一条建议，附一张权衡表。
4. 对回复应用 [**unslop**](/skills/unslop) skill。

不开 PR，不盯 PR，不跑 `architect`，除非这次调查是为改代码做准备。如果是，就交还给用户，重新路由到 [修 bug](/playbooks/bug-fix) 或 [新功能](/playbooks/feature)。

**回复：** 调查结果。对“我们确定吗？”这类问题，给出你真实的判断和理由。前提错了就反驳（见 Autonomy 一节）。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/investigation.md）
<<< @/upstream/skills/poteto-mode/playbooks/investigation.md{md}
:::
