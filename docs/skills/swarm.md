---
title: 蜂群：并行铺开与汇总
---

# 蜂群：并行铺开与汇总 <Badge type="info" text="swarm" />

> 把一件事拆成多份，或者让多个 worker 比赛做同一件事，全部跑完后汇成一份报告。适合覆盖型检查、竞速、批量验证、分片探索。

## 导读

### 它解决什么问题

有些工作的难点不在“想出最好的方案”，而在“每一处都要查到”。比如一个 monorepo 里 30 个包都要跑一遍检查，一个 PR 要从十个角度各验证一遍，或者同一个性能问题想让几个 worker 各自试一条路、谁先成功用谁。

主会话自己一个个做，会把上下文窗口塞满原始输出，也慢。随手派几个子代理，又常出两种事：某个 worker 悄悄没跑完，被当成通过；worker 报告里说“测了”，但没说测的是哪个提交、怎么测的，结果没法比。

swarm 把这类工作固定成四步：定题、并行铺开、汇总、报告。它要求每个 worker 的结果必须带上任务说明里点名的 SHA 和测量方法，缺了就重派一次，再缺就记为缺口，**缺口不算通过**。

### 在 pstack 里的位置

- [poteto-mode](/entry/poteto-mode) 的触发规则：“Fan-out → **swarm**”。需要并行铺开时走它。
- [Autopilot-full 剧本](/playbooks/autopilot-full) 第 4 步：代码就绪后，在那个 head 提交上用 swarm 铺开独立的验证者，全量跑一次。之后只有新行为、重新设计或大的新 diff 才再跑全量。
- 官方指南 [第 4 章](/guide/04-design) 和 [第 6 章](/guide/06-verify-and-ship) 讲了它和 arena 的分工。

swarm 的 worker 模型来自 `pstack-models.mdc` 的 `swarm workers` 行，默认 `claude-opus-5-5-high-fast`。[poteto-mode](/entry/poteto-mode) 规定“验证一律跑在 `swarm workers` 模型上”，所以这一行也决定了验证类子代理用什么模型。

### 和 arena、interrogate 的区别

三者都是并行派 worker，区别在“派出去做什么”和“回来怎么合”：

- [arena](/skills/arena)：所有人做**同一个**设计或代码任务，回来后选底稿、嫁接，合成一个产物。有交叉裁判。
- swarm：要么切片（每人一块，合起来是全覆盖），要么竞速（同一任务，按事先声明的规则选），要么两者混合。回来后汇成一张结果表。没有选底稿和嫁接这套流程，也没有交叉裁判。
- [interrogate](/skills/interrogate)：所有人都去攻破同一个改动。它借用的是 arena 的启动阶段，不是 swarm。

一个简单的判断：要的是**一个最好的东西**，用 arena；要的是**每一处的结论**，用 swarm。

### 运作流程

1. **定题。** 先写“完成条件”（done predicate）和最终要交回的东西。再选形状：
   - 切片：把工作切成互不重叠的几块，每个 worker 一块。
   - 竞速：N 个 worker 拿完全相同的任务说明。启动之前必须声明选法：`first pass`（第一个通过的就用）、`rank all`（全部排名）或 `best-of`（选最好的）。
   - 混合：既切片又竞速。
   然后选模型。会写文件的 worker 各给一个独立输出位置。验证或测量提交的 worker，任务说明里要写死具体 SHA；测量类还要写清方法（采样次数、一次采样是什么、顺序）。
2. **并行铺开。** 一条消息里启动所有 worker，`subagent_type: generalPurpose`，默认 `environment: "cloud"`，后台运行。只有需要访问用户本机的东西时才用 `"local"`。每份任务说明必须自成一体：目标、范围、负责的切片或竞速分组、怎么验证、报告什么。结果只能是 `PASS`、`ISSUES`、`BLOCKED` 三种，并附证据。发现缺陷的 worker 要把能证明的问题**全部**列出来，不能只报第一个。
3. **汇总。** 读最终结果。没记录 SHA 和方法的结果作废，重派一次；第二次还缺，就记为缺口。覆盖型任务，每个必需的切片都要有结果。竞速按事先声明的规则选。不要把 worker 的原始输出直接贴出来。
4. **报告。** 在对话里交一份汇总：结果表、每个问题一句话、缺口或掉队，用了竞速就写明选法。

### 一个例子

操作者刚给一个 monorepo 升级了 TypeScript 版本，想确认每个包都还正常。输入：

```text
/swarm 在 head 提交 4e1b9c0 上，对 packages/ 下每个包跑它自己的 check.sh。每包一个 worker，最后给我一份报告。
```

主会话：

1. 完成条件：`packages/` 下 12 个包，每个都有 `PASS`、`ISSUES` 或 `BLOCKED` 之一，且结果里记录了 SHA `4e1b9c0`。形状：切片。
2. 读 `swarm workers` 行，拿到 `claude-opus-5-5-high-fast`。12 个 worker 在同一条消息里启动，都在云端跑，每个的说明里写着自己负责的包名、SHA 和 `./check.sh` 命令。
3. 回来 12 份结果。其中 `packages/billing` 的结果没写 SHA，作废重派；第二次给出了 `ISSUES`。
4. 报告大致是：

```text
| 包 | 结果 | 说明 |
|---|---|---|
| billing | ISSUES | 2 处类型收窄失效，见 src/invoice.ts:88、src/tax.ts:31 |
| search | BLOCKED | check.sh 依赖本机 Redis，云端起不来 |
| 其余 10 个 | PASS | |

缺口：无。掉队：billing 首次结果缺 SHA，已重派一次。
```

`search` 那一条就是 `environment: "local"` 该出场的情况：worker 需要用户本机的东西。

### 值得学的地方

1. **缺口不算通过。** 这条规则看起来平常，却挡住了并行任务里最常见的漏洞：某个 worker 静默失败，最后报告里没人提，大家默认它过了。
2. **结果必须带上可复查的上下文。** 要求 worker 记录 SHA 和测量方法，不是形式主义。没有这两样，十个结果之间没法比，也没法判断某个“通过”到底测的是哪份代码。
3. **竞速的选法事先声明。** 先看结果再决定怎么选，很容易挑出自己想要的那个。把 `first pass`、`rank all`、`best-of` 写在启动之前，就堵住了这条路。

## 中文译文

**Frontmatter**

| 键 | 值 |
|---|---|
| `name` | `swarm` |
| `description` | 并行铺开 N 个 worker（干活的代理），等它们全部跑完，交回一份报告。用于 `/swarm`、“swarm this”，或者并行覆盖、竞速、多关卡检查（gauntlet）和探索。 |
| `disable-model-invocation` | `true`（模型不会自动加载这个 skill，只能由斜杠命令或其他 skill 显式调用） |

# Swarm

## 开始

启动任何东西之前，先开一个 todo 列表，每个阶段一条。

1. Frame（定题）
2. Fan out（并行铺开）
3. Aggregate（汇总）
4. Report（报告）

## 阶段 A：定题（Frame）

1. 写明完成条件（done predicate），以及 swarm 必须交回的产物或报告。
2. 选形状。切成若干片，或者让 N 个 worker 拿完全相同的任务说明竞速，或者两者混合。竞速或混合形状，启动之前要声明 `first pass`、`rank all` 或 `best-of`。
3. 从 `~/.cursor/rules/pstack-models.mdc` 的 `swarm workers` 一行选 worker 模型。如果这条规则或这一行不存在，用 `claude-opus-5-5-high-fast`。遇到 `auto` 或 `inherit-parent`，不填 `model`，让 worker 跑在父模型上。如果 Task 工具拒绝某个标识，改用默认值，并说明。如果它连默认值也拒绝，就从它的错误信息里找同一家族最接近的有效标识。模型之间的竞速，要提前写明每个分组用哪个模型。按 **poteto-mode** skill 的 Subagents 一节，按活儿给每个子代理选推理档位。
4. 会写文件的 worker，每个给一个独立的可写输出位置。worker 要验证或测量提交时，每份任务说明都要写明确切的 SHA。测量类任务说明还要写明方法（采样次数、一次采样是什么、顺序）。worker 在结果里把这两样都记下来。

## 阶段 B：并行铺开（Fan out）

在同一条消息里启动全部 N 个 worker，参数为 `subagent_type: generalPurpose`、`environment: "cloud"`、`run_in_background: true`，加上第 3 步选的模型；`auto` 或 `inherit-parent` 时不填模型。只有 worker 需要访问用户电脑上的东西时，才用 `environment: "local"`。

worker 必须从一个非默认的、已推送的分支开始时，传 `cloud_base_branch`。

每份任务说明都要能单独看懂。写明目标、范围、具体负责的切片或竞速分组、怎么验证、报告什么。报告用 `PASS`、`ISSUES` 或 `BLOCKED`，并附证据。能证明缺陷的 worker 报 `ISSUES`，并列出它能证明的每一个问题，不能只报第一个。

如果有 worker 掉队，就用剩下的 N-1 个继续，并记下来。

## 阶段 C：汇总（Aggregate）

读最终结果。结果里没记录任务说明点名的 SHA 和方法的，作废，把那个 worker 重派一次。第二次还缺，记为缺口。缺口不算通过。覆盖型任务，每个必需的切片都要有结果。竞速则按事先声明的选法来。选法只有 first pass、rank all 或 best-of。不要把 worker 的原始输出直接贴出来。

## 阶段 D：报告（Report）

在对话里交回一份汇总报告：一张结果表、每个问题一句话、缺口或掉队，用了竞速的话写明选法。

## 英文原文

::: details 展开英文原文（skills/swarm/SKILL.md）
<<< @/upstream/skills/swarm/SKILL.md{md}
:::
