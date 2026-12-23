---
title: 爬坡
---

# 爬坡 <Badge type="info" text="hillclimb" />

> 针对一个可测量的指标，朝目标持续改进：一次一个假设，一次一个测量，有效就留、无效就撤，每个被接受的改进一个提交。

## 导读

### 它解决什么问题

“把冷启动时间降一半”这种任务，Agent 容易犯三种错：一口气叠五个改动再测，不知道哪个起作用；测一次就下结论，被噪声骗了；第一次小胜就收工，或者卡住后悄悄放宽目标。

爬坡剧本把整个过程做成一个有记录的实验循环：先证明测量工具灵敏，再冻结它；每次只改一处，前后测量加回归测试；所有尝试（包括失败的）都记进 `decision.tsv`；停机条件同时要求“达到目标”和“最少尝试次数”，防止早期运气好的一次就收工。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：任务是持续改进一个指标。一次性修复走 [修 bug](/playbooks/bug-fix) 或 [性能问题](/playbooks/perf-issue)。
- 第 2 步搭测量工具，是原则 [造杠杆](/principles/build-the-lever) 的应用，并用 [`benchmark-checklist`](/skills/benchmark-checklist) 审查。
- 第 3 步用 [`show-me-your-work`](/skills/show-me-your-work) 开决策日志。
- 第 4 步借用 [性能问题](/playbooks/perf-issue) 剧本里七条心法的顺序（只借顺序，不借它“达标就停”的规则）。
- 无人值守时，借用 [自主运行](/playbooks/autonomous-run) 的唤醒机制（只借唤醒，不借它的停止规则）。
- 涉及的原则：[证明它能用](/principles/prove-it-works)、[守住上下文窗口](/principles/guard-the-context-window)、[先拆开再串行化共享状态](/principles/separate-before-serializing-shared-state)、[按可验证单元排序](/principles/sequence-verifiable-units)、[懒惰协议](/principles/laziness-protocol)。
- 最后跑 [开 PR](/playbooks/opening-a-pr)，被接受的提交按落地顺序叠起来。

### 运作流程

1. 先摸清工作负载和架构，选一个能复现用户抱怨的场景；定一个指标、方向、停止条件。
2. 搭测量工具，证明它分得清难易场景，审查后冻结；记录基线和回归测试的绿灯。
3. 开 `decision.tsv`，每次尝试一行。
4. 每个假设都要指向具体机制。
5. 循环：下派一个改动 → 前后测量 + 回归测试 → 超过噪声且测试全绿才保留，否则完整撤回 → 记一行。
6. 遇到平台期，换方向、组合差一点成功的尝试、重读源码。
7. 达到停止条件，或剩下的想法不值得再试，才停。
8. 开 PR。

### 例子

用户输入：

```text
/poteto-mode 把 CLI 的冷启动时间往下压。目标：比现在快至少 50%，而且至少试 10 轮。
```

Agent 的做法：

1. 追踪启动路径，发现时间和 `~/.config` 里的插件数量强相关。用户的机器上有 40 个插件，所以选“40 个插件”作为目标场景，“0 个插件”作为对照。停止条件照用户的：中位数比基线快 ≥ 50%，且 ≥ 10 轮。
2. 写 `bench/startup.sh`：跑 20 次取中位数，打印错误数和加载的插件数。0 插件 180 ms，40 插件 1240 ms，工具分得开。用 `benchmark-checklist` 审过后冻结。基线 1240 ms，`pnpm test` 全绿。
3. 建 gitignore 掉的 `decision.tsv`。
4. 第一个假设：“插件 manifest 每次启动都同步全量解析，阻塞了第一条输出”。
5. 循环 14 轮。比如：第 3 轮“manifest 结果按 mtime 缓存”，1240 → 820 ms，保留；第 5 轮“并发加载插件”，820 → 805 ms，在噪声里，撤回；第 9 轮“只有用到的子命令才加载对应插件”，820 → 540 ms，保留。每轮一行记录。
6. 第 6 到 8 轮连续三次被拒，换方向：从“加载更快”换成“少加载”，于是有了第 9 轮。
7. 第 14 轮时 540 ms，比基线快 56%，且已超过 10 轮，停。
8. 开 PR，4 个被接受的提交按顺序叠放。

回复：指标和目标，1240 → 540 ms（-56%），14 轮（保留 4、撤回 10），每个接受的修复一行，`decision.tsv` 路径，以及下一步最值得试的想法（把 TypeScript 运行时换成预编译的产物）。

### 值得学的地方

- **停止条件里带一个尝试次数下限。** “至少好 50% 且至少 10 轮”这种形状，防止运气好的第一次就结束。很少有人想到这一点。
- **先证明测量工具灵敏，再冻结它。** 工具分不清难易场景时，后面所有数字都没意义。冻结之后不许改，防止“改尺子”来达标。
- **失败的尝试也记账。** `decision.tsv` 每轮读一遍，Agent 就不会重复试已经被否掉的想法，人也能事后审计。

## 中文译文

### 爬坡

**指标和实验的可信度归你。你负责监督和审查。尝试交给下派的子代理。** 适用于针对一个可测量的东西、朝着目标持续迭代改进。一次性修复属于修 bug 或性能问题。这个剧本是那个循环。

核心纪律：一次改动，一次测量，保留或撤回。绝不叠加未测试的改动，也绝不靠读代码宣称赢了（[**prove-it-works**](/principles/prove-it-works) 原则 skill）。

1. 选指标之前，先摸清工作负载和架构。追踪目标，说出能影响结果的真实工作负载维度（数据量、历史、状态、并发），选一个能复现用户抱怨的场景。如果没有场景能复现，就去修复现，而不是爬坡。然后定下一个指标、什么方向算更好，以及一个可检查的停止条件（stop predicate）。这个条件要把目标和尝试次数下限配成一对，让早期运气好的一次胜利没法结束这次运行（例子“比基线至少好 50%，且至少 10 轮”就是这个形状）。用户给了数字就用用户的，否则和用户商定。
2. 搭测量工具（harness），证明它足够灵敏，然后冻结它（[**build-the-lever**](/principles/build-the-lever) 原则 skill）。跑几种对比鲜明的真实工作负载，确认目标场景能复现症状，较轻的场景也如预期那样拉开差距。如果工具区分不出它们，就修改工作负载或指标。冻结前用 [**benchmark-checklist**](/skills/benchmark-checklist) skill 审一遍测量工具，并让它打印错误数和完成的工作量。冻结之后，一条可重复的命令输出指标，采样次数足以压过噪声（取 N 次的中位数，不是单次运行）。做任何改动之前，记录基线指标，以及回归门禁（必须保持通过的测试）的一次绿灯运行。
3. 用 [**show-me-your-work**](/skills/show-me-your-work) skill 开决策日志。一个 `decision.tsv`，每次尝试一行：id、假设、改动、之前、之后、变化量、测试、结论（保留或撤回）、备注。每次尝试前读一遍。不要放进代码树（加进 gitignore）。
4. 每个假设都要以第 1 步的架构模型为依据，让它说出具体机制（“把 X 移出启动路径，因为它阻塞首次绘制”），而不是“试试加点 memo”。如果是性能指标，按性能问题剧本（[`playbooks/perf-issue.md`](/playbooks/perf-issue)）第 2 步里的性能心法给假设排序。只借它们的顺序，不借那一步的停止规则。
5. 循环，每轮一个假设：
   - 把改动交给一个子代理，用你配置的 hillclimb 模型（默认 `claude-opus-5-5-xhigh-fast`），范围要窄。每个子代理的推理档位按活来定，见 Subagents 一节。你负责监督和审查 diff，不要自己敲（[**guard-the-context-window**](/principles/guard-the-context-window) 原则 skill）。同时有几个互相独立的假设可试时，把它们铺给并行的子代理，每个在自己的 worktree 里（[**separate-before-serializing-shared-state**](/principles/separate-before-serializing-shared-state) 原则 skill）。
   - 用冻结的测量工具做前后测量，并跑回归门禁。
   - 只有指标的变化超出噪声、且门禁保持绿灯，才接受。否则完整撤回这个改动。“可能有用”的微调不保留。
   - 每个被接受的修复一个提交，只暂存你改过的文件（`git add <files>`，绝不用 `-A`）。无论保留还是撤回，都记一行。
   每轮都以一次检查结束，然后才开始下一轮（[**sequence-verifiable-units**](/principles/sequence-verifiable-units) 原则 skill）。如果是无人值守运行，只从自主运行剧本（[`playbooks/autonomous-run.md`](/playbooks/autonomous-run)）借用唤醒机制，不借它的停止规则。
6. 冲过第一个平台期。停滞时，比如连续几次被拒，换一个类别，把差一点成功的尝试组合起来，重读源码，或者试更激进的方案，然后才能下结论说坡爬完了。正确性和简洁性比数字更重要。破坏行为的胜利要撤回，保持住数字的简化要保留（[**laziness-protocol**](/principles/laziness-protocol) 原则 skill）。
7. 停止条件满足，或者剩下的想法收益很小、不值得付出成本时，停。不要放宽停止条件来满足它，也不要在还有便宜的、没试过的假设时放弃。如果卡住了，说出来，不要原地打转。
8. 执行 [**开 PR**](/playbooks/opening-a-pr)，被接受的提交按落地顺序叠放。

**回复：** 指标和目标，从基线到最终值及百分比变化，运行的轮数（保留与撤回各多少），每个被接受的修复一行，`decision.tsv` 的路径，以及如果继续推进，你下一个最想试的想法。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/hillclimb.md）
<<< @/upstream/skills/poteto-mode/playbooks/hillclimb.md{md}
:::
