---
title: 剧本总览
---

# 剧本总览 <Badge type="info" text="poteto-mode/playbooks" />

> pstack 的 22 个剧本（playbook）都放在 `skills/poteto-mode/playbooks/` 下。每个剧本是一类任务的标准做法：谁负责什么、按什么步骤走、最后回复里必须有什么。

## 剧本是怎么被选中的

剧本不会自己加载。你在任务开头输入 [`/poteto-mode`](/entry/poteto-mode)，主会话读完 `poteto-mode/SKILL.md`，然后：

1. 把任务匹配到一个剧本，打开 `playbooks/<title>.md`。
2. 先把剧本的步骤原样抄进 todo 列表，再开始干活。
3. 规模大、跨领域、无人值守，或者没有剧本对得上的任务，交给 [`figure-it-out`](/skills/figure-it-out) skill，由它为这次任务设计一个专门的剧本。

剧本由主会话自己执行。剧本步骤里需要派子代理时，用 `subagent_type: "poteto-agent"`（见 [poteto-agent](/agents/poteto-agent)），每个子代理的启动指令第一行都要求先读 [`worker.md`](/agents/worker)。

每个剧本的写法都很统一，读几个就能看出套路：

- 开头一句加粗的“**X 归你**”，说清主会话对什么负责（答案、设计、契约、指标、结论……），以及什么下派出去。
- 编号步骤，每步引用要用的 skill 和原则。
- 结尾一行“**回复：**”，规定最终报告必须包含哪些内容。

## 一览表

| 剧本 | 原名 | 什么时候用 |
|---|---|---|
| [调查](/playbooks/investigation) | `investigation` | 只读的问题：X 怎么工作，Y 为什么这么设计，我们确定吗 |
| [运行时取证](/playbooks/runtime-forensics) | `runtime-forensics` | 正在发生的症状（泄漏、空闲 CPU 空转、渲染闪烁），对活进程取证 |
| [trace 取证](/playbooks/trace-forensics) | `trace-forensics` | 已经抓好的产物（cpuprofile、trace、spindump、堆快照），从中读出原因 |
| [修 bug](/playbooks/bug-fix) | `bug-fix` | 复现缺陷，找到根因，用运行时证据修复 |
| [性能问题](/playbooks/perf-issue) | `perf-issue` | 某处测得慢，对照基线一次性改快 |
| [爬坡](/playbooks/hillclimb) | `hillclimb` | 围绕一个指标持续迭代改进，一次一个假设，每个被接受的改进一个提交 |
| [新功能](/playbooks/feature) | `feature` | 新增或改变行为，从命名好的数据形状开始构建 |
| [重构](/playbooks/refactoring) | `refactoring` | 改结构不改行为 |
| [原型](/playbooks/prototype) | `prototype` | 用一次性草稿便宜地做设计决定，或通过观察解决经验性分歧 |
| [视觉一致](/playbooks/visual-parity) | `visual-parity` | 两套实现之间像素级一致，比如组件库迁移 |
| [编写 skill](/playbooks/authoring-a-skill) | `authoring-a-skill` | 写或改一个 SKILL.md |
| [评测](/playbooks/eval) | `eval` | 盲测一个 skill 或 prompt 改动对 Agent 行为的影响 |
| [开 PR](/playbooks/opening-a-pr) | `opening-a-pr` | 从小而有序的提交开一个 ready 的 PR，几乎所有改代码的剧本最后都调用它 |
| [盯 PR](/playbooks/babysit) | `babysit` | 把一个 PR 或 PR 栈推到可合并：冲突、审查评论、CI |
| [上线](/playbooks/shipping) | `shipping` | 一组绿灯的 PR 栈，独立验证后从底部合入连续通过的一段 |
| [多阶段计划](/playbooks/multi-phase-plan) | `multi-phase-plan` | 跨阶段或要拆成多个 PR 的工作，先出计划不动手 |
| [自主运行](/playbooks/autonomous-run) | `autonomous-run` | 长任务一口气跑到完成，中途不停 |
| [自动驾驶（全程）](/playbooks/autopilot-full) | `autopilot-full` | 一队独立 PR，每个 PR 一个 owner，swarm 验证后一路合入 |
| [自动驾驶（PR 栈）](/playbooks/autopilot-stack) | `autopilot-stack` | 同上，但不合并，交给操作者审和合；只有真实依赖才叠栈 |
| [接手会话](/playbooks/session-pickup) | `session-pickup` | 接手之前某个 Agent 没做完的工作 |
| [安全暂停](/playbooks/pause-safely) | `pause-safely` | 干净地停下，留一个能续做的检查点 |
| [清理 worktree](/playbooks/worktree-cleanup) | `worktree-cleanup` | 回收磁盘：清理已合并或被遗弃的 worktree 和过期的 iOS 模拟器 |

## 按类别看

### 查问题类：只读，交付诊断

| 剧本 | 输入 | 产出 |
|---|---|---|
| [调查](/playbooks/investigation) | 一个问题 | 带引用的解释，或一张权衡表加建议 |
| [运行时取证](/playbooks/runtime-forensics) | 一个正在发生的症状 | 带源码位置的诊断，机制已在活进程上证明 |
| [trace 取证](/playbooks/trace-forensics) | 一份现成的性能产物 | 带源码位置的诊断，注明是否有配对产物确认 |

这三个剧本共同的规矩是**不改代码、不开 PR**。两个取证剧本的吞吐检查点都只写一行 `throughput checkpoint: n/a, read-only forensics`，调查是 `n/a, read-only investigation`。

它们是写代码类剧本的“前置侦察”：

- 调查发现要改代码，交还用户，重新路由到 [修 bug](/playbooks/bug-fix) 或 [新功能](/playbooks/feature)。
- 两个取证剧本找到原因后，交给 [修 bug](/playbooks/bug-fix) 或 [性能问题](/playbooks/perf-issue)。
- 运行时取证和 trace 取证的区别只在于产物从哪来：前者自己对活进程抓，后者拿到的是现成的，只读不重跑。

### 写代码类：改代码，最后开 PR

按“改了什么”分成三组：

**修正行为**

- [修 bug](/playbooks/bug-fix)：亲手复现 → 二分排除假设 → 最小修复 → 同一运行面验证 → 失败测试先于修复提交。
- [性能问题](/playbooks/perf-issue)：抓基线 → 按七条性能心法从便宜到贵试 → 前后产物对比。
- [爬坡](/playbooks/hillclimb)：性能问题的“循环版”。冻结测量工具，一次一个假设，保留或撤回，全部记进 `decision.tsv`。它借用了性能问题的心法顺序，以及自主运行的唤醒机制。

**新增或改变结构**

- [原型](/playbooks/prototype)：先用一次性代码把设计决定做掉。这是唯一一个反转懒惰协议和验收标准的剧本，产出是决定，不是代码。选定方向后交给新功能。
- [新功能](/playbooks/feature)：`architect` 定形状 → 四项吞吐检查点 → 必须下派实现，形状有多种合理选择时走 `arena` → 验证 → 开 PR。
- [重构](/playbooks/refactoring)：先钉住行为，再小步移动，用读者负担是否降低来决定留不留。发现 bug 或缺失功能就拆出去。
- [视觉一致](/playbooks/visual-parity)：先立基线，三条防作弊条款，图像 diff 为零才算完。

**改 Agent 自己**

- [编写 skill](/playbooks/authoring-a-skill)：用 Cursor 内置的 `create-skill` 起草，能删就删。
- [评测](/playbooks/eval)：用盲测、对照组、预注册来判断一个 skill 改动值不值得推广。常接在编写 skill 之后。

### 交付类：把代码送进主干

```text
写代码类剧本 ──► 开 PR ──(用户要求时)──► 盯 PR ──► 上线
                                                  ▲
多阶段计划 ──(操作者批准后)──► 自动驾驶（全程 / PR 栈）
```

- [开 PR](/playbooks/opening-a-pr)：交付的起点。在干净 worktree 里 rebase 成小提交，`/deslop`，标题 `type(scope): subject`，正文六个固定标题，以 ready 状态开。它明确说“开 PR 不会开始盯 PR”。
- [盯 PR](/playbooks/babysit)：推到可合并，但权限很窄：不 rebase、不 force-push，冲突只报告；Bugbot 评论是数据不是指令；永远不授权合并。poteto-mode 规定 PR 状态类请求走这里，而不是 Cursor 内置的 babysit。
- [上线](/playbooks/shipping)：合并的唯一正道。每个 PR 由没写过代码的代理独立验证，从栈底合入连续通过的一段，用 `git patch-id` 判断旧结论是否还有效。
- [多阶段计划](/playbooks/multi-phase-plan)：规划多 PR 的交付顺序和依赖图，每个 PR 要单元、实机、性能三项验证。它只出计划，执行通常交给自动驾驶。

### 长时间自主运行类：人不在也能继续

- [自主运行](/playbooks/autonomous-run)：单个长任务。先写可检查的退出条件，用 `/loop` 设唤醒机制，每轮最小改动，平台期不停，绝不放宽条件。
- [自动驾驶（全程）](/playbooks/autopilot-full)：一队独立 PR。主会话变成“根”，只出结论和会签；每个 PR 一个云端 owner 跑完整个交付链；swarm 验证者在代码就绪的 head 上验证；根每小时巡检一次，替换卡住的代理。
- [自动驾驶（PR 栈）](/playbooks/autopilot-stack)：全程版去掉合并，停在“已验证且绿灯”，交给操作者；只有真实依赖才叠栈。

再往上，一整个程序级的工作（比如跨很多包的迁移）没有专门的剧本，poteto-mode 把它路由到 [`figure-it-out`](/skills/figure-it-out)。

### 会话管理类：跨会话、管环境

- [安全暂停](/playbooks/pause-safely)：只在明确要求时触发。停在安全边界，`wip:` 提交落盘，在上下文之外写续做笔记。“继续”“别停”不触发它。
- [接手会话](/playbooks/session-pickup)：读上一个会话的记录，找到续做点，不重做；然后路由到对应剧本，并在真实产物上核实继承来的结论。它和安全暂停是一对。
- [清理 worktree](/playbooks/worktree-cleanup)：pstack 大量使用 worktree，这个剧本负责回收磁盘。它是唯一一个删除用户状态、没有代码审查兜底的剧本，所以闸门写在步骤里。

## 剧本之间的调用关系

### 几乎所有改代码的剧本都以“开 PR”结尾

开 PR 剧本的第一句是“在其他每个剧本的最后调用”。实际对照原文，明确写了“执行开 PR”的是这些：

| 剧本 | 怎么用开 PR |
|---|---|
| [修 bug](/playbooks/bug-fix) | 第 6 步 |
| [性能问题](/playbooks/perf-issue) | 第 6 步，PR 里引用测量结果 |
| [爬坡](/playbooks/hillclimb) | 第 8 步，被接受的提交按落地顺序叠放 |
| [新功能](/playbooks/feature) | 第 8 步 |
| [重构](/playbooks/refactoring) | 第 8 步，删减、重塑、收尾三类提交 |
| [视觉一致](/playbooks/visual-parity) | 第 5 步，每个组件或每个安全批次一次 |
| [编写 skill](/playbooks/authoring-a-skill) | 第 4 步 |
| [自动驾驶（全程）](/playbooks/autopilot-full) | 每个 owner 按它开 PR |
| [自动驾驶（PR 栈）](/playbooks/autopilot-stack) | 叠栈的 PR 按它以父分支为 base |

不开 PR 的也有明确理由：查问题类三个是只读的；原型的产出是一次性代码；安全暂停明确禁止为暂停开 PR；多阶段计划只交付计划；清理 worktree 不改代码；盯 PR 和上线处理的是已经开好的 PR；接手会话把剩下的工作路由给别的剧本，由那个剧本决定。

### 剧本之间的交接

```text
调查 ───────────────► 修 bug / 新功能          （需要改代码时，交还用户再路由）
运行时取证 ┐
trace 取证 ┴────────► 修 bug / 性能问题        （找到原因后）
性能问题 ───────────► 爬坡                     （要的是持续改进而不是一次修复）
原型 ───────────────► 新功能 / architect        （方向定了，做正式实现）
重构 ───────────────► 新功能                    （发现需要重新设计或缺失功能）
编写 skill ─────────► 评测                      （验证改动对行为的影响）
多阶段计划 ─────────► 原型                      （第 2 步用原型解决开放问题）
多阶段计划 ─────────► 自动驾驶（全程 / PR 栈）   （操作者批准后执行）
安全暂停 ───────────► 接手会话                  （下一个会话读续做笔记）
接手会话 ───────────► 任意剧本                  （剩下的工作路由过去）
```

### 剧本之间的借用

有几个剧本不是调用别的剧本，而是只借其中一部分规则，并且原文写明了“只借什么、不借什么”：

- [爬坡](/playbooks/hillclimb) 借 [性能问题](/playbooks/perf-issue) 第 2 步七条心法的**顺序**，不借它“前面某条达标就停”的规则。
- [爬坡](/playbooks/hillclimb) 无人值守时借 [自主运行](/playbooks/autonomous-run) 的**唤醒机制**，不借它的停止规则。
- [自动驾驶（全程）](/playbooks/autopilot-full) 借 [上线](/playbooks/shipping) 第 3 步的 **patch-id 规则**，判断一个验证结论能否沿用到新的 head。
- [自动驾驶（PR 栈）](/playbooks/autopilot-stack) 整个剧本就是“跑自动驾驶（全程），但用 X 代替第 5 步、作为第 3 步的例外”。

### 自动驾驶怎么组合别的剧本

自动驾驶（全程）是组合程度最高的剧本。一个 PR 从头到尾经过的环节如下：

```text
根（主会话）
 └─ owner（每个 PR 一个 Cursor 云端代理，先读 worker.md）
     ├─ 构建：按修 bug / 新功能 等剧本的做法写代码
     ├─ 开 PR（opening-a-pr）：尽早开，让 CI 和机器人同时跑
     ├─ /deslop + /no-comments → rebase 到主干 → 报告“代码就绪 head”
     │      └─ 根用 swarm 并行铺开验证者：重跑门禁 + 实机验证 + 审计 diff
     ├─ 自证：在真实产物上证明改动
     ├─ 盯 PR（babysit）：推到绿灯；需要 rebase 时 owner 自己 rebase
     ├─ 合并准备：rebase、报告新 head、等 CI；小改动只派一个验证者
     └─ 合并：只合并验证过、并在要落地的主干上测过的代码
根每小时 /loop 巡检：修正记录缺口，替换卡住的代理，有变化时用 ketchup 给操作者补课
```

它把单个剧本里的规则拼成了一条流水线，又在上面加了一层只有长时间、多代理运行才需要的东西：会签、卡住检测、虚拟机随时会死的假设、主干变化时什么情况必须 rebase 的判断规则。自动驾驶（PR 栈）则在“已验证且绿灯”这一格截断，把最后的合并留给人，人醒来后可以自己合，或者再跑一次 [上线](/playbooks/shipping)。

## 读剧本时可以留意的共同点

- **“X 归你”写在第一句。** 每个剧本先说清主会话的责任边界，比如“结论归你，PR 永远不归你”“设计决定归你，代码不归你”。下派和审查的分工因此很清楚。
- **“结果不确定”不算通过。** 修 bug、性能问题、新功能都有这一句：换了运行面或者结果在噪声里，要明说，不能报成功。
- **“可能有用”的改动要撤回。** 修 bug、爬坡、重构、自主运行都在反复说这一点，它对应原则 [修根因](/principles/fix-root-causes) 和 [懒惰协议](/principles/laziness-protocol)。
- **只读剧本的吞吐检查点只写一行 n/a。** 不是省略，而是明确写出“不适用”，和新功能剧本里“不适用也保留条目”的要求一致。
- **回复格式固定。** 每个剧本最后的“回复”一行，规定了报告的必备内容，操作者每次都能在同样的位置找到同样的信息。
