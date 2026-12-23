---
title: 性能问题
---

# 性能问题 <Badge type="info" text="perf-issue" />

> 某个东西慢了，要你测出来、找到原因、改快。每个修法都绑定一次测量，不靠读源码判断。

## 导读

### 它解决什么问题

性能问题上，Agent 很爱“读代码优化”：看到一个循环就说是瓶颈，加个缓存，然后宣布“应该快了不少”。没有基线，没有前后对比，也没人知道快了多少、是不是测了别的东西。这个剧本要求先抓基线 trace，修完再抓一次，对比两份产物，并且把数字写进 PR。

它还给了一个很实用的思路顺序：七条“性能心法”（performance mantras），从最便宜的“干脆别做”开始，一条满足目标就停。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：用户报告某处慢，要一次性修掉。
- 抓 trace 用操控 skill（`control-ui` / `control-cli`）；每个数字都要用 [`benchmark-checklist`](/skills/benchmark-checklist) 审一遍。
- 修法跨函数边界时先跑 [`architect`](/skills/architect)。
- 背后的原则：[解释这个数字](/principles/explain-the-number)、[证明它能用](/principles/prove-it-works)、[按可验证单元排序](/principles/sequence-verifiable-units)。
- 如果要的是围绕一个指标持续改进，而不是一次性修复，改走 [爬坡](/playbooks/hillclimb)。爬坡剧本借用了这里的七条心法排序。
- 最后跑 [开 PR](/playbooks/opening-a-pr)。

### 运作流程

1. 用操控 skill 抓基线 trace，用 `benchmark-checklist` 审基线。
2. 追踪代码，提出假设；按七条心法从便宜到贵地试，满足目标就停。
3. 规划修法，下派实现，审 diff，抓修复后的 trace。每次尝试验证完再试下一个。
4. 解析并对比两份产物（比如 JSON 导进 sqlite 再 diff）。
5. 在 PR 里引用测量结果。
6. 开 PR。

### 例子

用户输入：

```text
/poteto-mode 打开一个 5000 行的 diff 时，编辑器要卡 3 秒左右才能滚动。
```

Agent 的做法：

1. 用 `control-ui` 打开准备好的 5000 行 diff，录一个 CPU profile。主线程阻塞 2.9 秒（5 次取中位数）。用 `benchmark-checklist` 核对：缓存已预热，测的确实是打开 diff 的路径，不是插件加载。
2. 追踪热点：`computeInlineDiff` 对每一行都算了一次字符级 diff，而大部分行在首屏外。按心法排序：第 1 条“别做”不成立（用户最终会滚到）；第 2 条“别重复做”有一点；第 4 条“晚点做”最合适，只算可见区域。
3. 下派子代理改成按视口懒计算，审 diff，重新抓 profile。
4. 两份 profile 导进 sqlite 对比：阻塞从 2.9 秒降到 0.21 秒，`computeInlineDiff` 的自身耗时降了 96%。
5. 把基线、修复后数值、profile 路径写进 PR 的 `## Verification`。
6. 开 PR。

回复只有四项：基线 2.9 s，修复后 0.21 s，变化 -93%，产物路径。

### 值得学的地方

- **七条心法给了一个“先问要不要做”的顺序。** 大部分 Agent 一上来就“做得更便宜”（第 7 条）。这里把它放在最后，最便宜的优化是删掉没人用的工作。
- **“不确定”不算通过。** 测量结果在噪声里、或者测错了运行面，要标出来，不能当成功报告。
- **数字必须带产物。** 回复要求给出产物路径，别人可以拿着同一份 trace 复核。

## 中文译文

### 性能问题

**测量这件事归你。你负责规划、审查、核实数字。** 每个修法都绑定一次测量。不要用读源码代替测量。

1. 用对应的操控 skill 抓一份基线 trace。用 [**benchmark-checklist**](/skills/benchmark-checklist) skill 审查这份基线，之后的每个数字也一样审。
2. 追踪代码，给假设打底。没先跑过，不要断言性能上限在哪。
   按顺序试性能心法，最便宜的先试：
   1. 别做。结果没人用的工作直接停掉，而不是把它做得更便宜。
   2. 做，但别重复做。
   3. 少做。
   4. 晚点做。
   5. 趁没人看的时候做。
   6. 并发做。
   7. 做得更便宜。

   前面某条心法已经达标，就停。
3. 根据 trace 规划修法。如果修法跨函数边界，先跑 [`architect`](/skills/architect)。把实现下派给一个子代理，用你配置的 perf-issue 模型（默认 `claude-opus-5-5-xhigh-fast`）。每个子代理的推理档位按活来定，见 Subagents 一节。审查 diff。抓一份修复后的 trace。
   应用 [**sequence-verifiable-units**](/principles/sequence-verifiable-units) 原则 skill，每次尝试验证完再试下一个。
4. 解析并对比产物（JSON 导进 sqlite，再 diff）。“结果不确定”或者换了运行面都不算通过，要标出来。
5. 在 PR 里引用测量结果。
6. 执行 [**开 PR**](/playbooks/opening-a-pr)。

如果要的是针对某个指标的持续改进，而不是一次性修复，用 [爬坡（Hillclimb）剧本](/playbooks/hillclimb)（`playbooks/hillclimb.md`）。

**回复：** 基线数值，修复后数值，变化量，产物路径。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/perf-issue.md）
<<< @/upstream/skills/poteto-mode/playbooks/perf-issue.md{md}
:::
