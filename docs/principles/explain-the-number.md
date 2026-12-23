---
title: 解释这个数字
---

# 解释这个数字 <Badge type="info" text="principle-explain-the-number" />

> 在测量之前，以及在相信、汇报或依据一个测出来的数字行动之前，先找出是什么限制了它，并排除它测到的其实是别的东西。

## 导读

### 它解决什么问题

“优化后快了 3 倍”是 Agent 最爱报的结果之一，也是最常出错的。常见的错法：

- 新代码路径抛了异常，提前返回了，所以快。
- 第二次跑命中了缓存，所以快。
- 基线没预热，对照组没调优，所以显得新版快。
- 两次运行之间本来就有 40% 的波动，3 倍里有一半是噪声。

这些错误在数字本身上看不出来。数字看着越漂亮，越要问它到底测了什么。

### 在 pstack 里的位置

它属于 Verification 组。原文最后一段把它和 [`benchmark-checklist`](/skills/benchmark-checklist) skill 连起来：性能数字要跑那份清单。`poteto-mode` 的触发规则里也有一条：“测出了一个数字 → 跑 benchmark-checklist”。[Perf issue 剧本](/playbooks/perf-issue) 和 [Hillclimb 剧本](/playbooks/hillclimb) 里每一个“快了多少”的结论，都在这条原则的管辖范围里。

### 怎么用

1. 跑之前：写下这个数字要支撑的决策，什么结果会改变决策，噪声底线是多少。
2. 跑的时候：采 profile 或计数器，找到限制结果的那个资源或代码路径。问“为什么不是两倍”。
3. 跑完：列出这个数字还可能在测的东西，逐个用证据排除。
4. 汇报：数字旁边写上运行次数、波动范围和限制因素。

### 对照：违反 vs 遵守

违反：

```ts
console.time('parse');
for (let i = 0; i < 1000; i++) parseConfig(input);
console.timeEnd('parse');
// 旧版 820ms，新版 190ms。回复：“解析速度提升 4.3 倍。”
```

没有检查返回值。实际上新版对这个 `input` 在第一行就抛了异常，被外层 `try/catch` 吞掉了，测到的是“抛异常有多快”。

遵守：

```ts
// 决策：新解析器是否替换旧的。只有提升 > 1.5x 且波动 < 10% 才替换。
const runs = 10;
const samples: number[] = [];
for (let r = 0; r < runs; r++) {
  const t0 = performance.now();
  for (let i = 0; i < 1000; i++) {
    const out = parseConfig(input);
    if (out.entries.length !== 412) throw new Error('wrong result'); // 排除“没真正干活”
  }
  samples.push(performance.now() - t0);
}
report({ runs, median: median(samples), spread: max(samples) - min(samples) });
// 再用 --cpu-prof 跑一次，看时间花在哪：限制因素是 tokenizer 里的正则回溯
```

汇报写成：“新版中位数 310ms，旧版 820ms，10 次运行，波动 ±18ms。限制因素是 tokenizer 正则（profile 中占 64%）。已确认每次都解析出 412 条。”

### 一个场景

用户输入：

```text
/poteto-mode 新的 prompt 在 eval 上从 71% 涨到 78%，帮我写个总结发到群里。
```

Agent 的做法：它先没写总结，而是按原文对评测结果的三问去查：每次运行是否都真的完成了任务（发现有 6 条因为超时被记为跳过，跳过的不计入分母）、差距是否在多次试验和不同模型上都成立（换一个模型只涨了 1%）、这个场景本身重不重要。回复里点名“解释这个数字”，说明它改变的决定：总结里改报“在模型 A 上 +7%，模型 B 上 +1%，含 6 条超时”，而不是一个 +7% 的标题。

### 值得学的地方

- “跑之前先写下决策”很少有人做到。它把测量从“看看结果”变成“回答一个问题”，也让你知道什么时候可以停。
- “为什么不是两倍？”是一个好用的追问：逼你说出瓶颈。说不出来，就说明你还不理解这个数字。
- 它明确说读代码得来的猜测不算限制因素，必须来自运行时的 profile 或计数器。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-explain-the-number` |
| `description` | 在你测量之前，以及在你相信、汇报或依据一个测出来的数字行动之前，用这条：加速比、回归、吞吐、延迟或评测结果。找出是什么限制了它，并排除它测到的其实是别的东西、而不是你以为的那份工作。 |
| `disable-model-invocation` | `true` |

### 解释这个数字

- **跑之前先写下决策。** 写明哪个结果会改变这个决策，以及噪声底线（noise floor）。多次运行之间的波动比效果还大时，就停。
- **问“为什么不是两倍？”** 说出限制这个结果的资源或代码路径，依据是运行期间采集的 profile 或计数器。读代码得来的猜测不算限制因素。
- **列出这个数字还可能在测什么**（错误、被跳过或命中缓存的工作、根本没执行的代码、没调优的那一侧、噪声、小到无关紧要的部分），并逐一用证据排除。
- **把运行次数、波动范围和限制因素跟数字放在一起。**

性能数字，跑一遍 [benchmark-checklist](/skills/benchmark-checklist) skill。评测结果，要问：是否每次运行都真的完成了任务，差距在多次试验和不同模型之间是否都成立，这个场景本身是否重要。

## 英文原文

::: details 展开英文原文（skills/principle-explain-the-number/SKILL.md）
<<< @/upstream/skills/principle-explain-the-number/SKILL.md{md}
:::
