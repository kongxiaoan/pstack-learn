---
title: 没有剧本时自己设计一个
---

# 没有剧本时自己设计一个 <Badge type="info" text="figure-it-out" />

> 任务大到或者特殊到没有现成剧本可套时用：大规模迁移、多部分的大改动、你要离开一段时间回来再审的工作。先设计一套可审计的工作流，再按假设、实验、验证的循环执行，全程记录决策。

## 导读

### 它解决什么问题

[poteto-mode](/entry/poteto-mode) 给常见任务准备了二十多个剧本：修 bug、性能、功能、重构、上线等。但有些工作套不进任何一个，比如“把 100 个组件从旧样式系统迁到新的”“把整个服务从 REST 换成 gRPC”。这类工作量大、步骤多、常常要跑好几个小时甚至过夜。

这时 Agent 如果直接开干，常见的结局是：跑了几个小时，交回一句“完成了”，你回来根本没法判断哪些是真的做完、哪些是糊过去的、中间做过哪些关键选择。

figure-it-out 的回答是：**交付的第一样东西不是代码，而是工作流本身。** 先设计一组阶段，严格程度和任务的风险匹配；每个工作单元按科学方法跑（假设、最小改动、测量、保留或回滚）；全程用 [show-me-your-work](/skills/show-me-your-work) 记录决策。你回来时，拿着决策记录加 diff，就能判断能不能信。

### 在 pstack 里的位置

- [poteto-mode](/entry/poteto-mode)：“Large, cross-cutting, or unattended work, or a task no playbook fits, routes to the **figure-it-out** skill.” 大的、跨领域的、无人值守的，或者没有剧本能套的任务，都路由到这里。
- [Refactoring 剧本](/playbooks/refactoring)：大型或跨领域的结构性工作归 figure-it-out，Refactoring 只管中小型改动。
- 它往下调用：[architect](/skills/architect)（单向门的设计决策，architect 又会跑 [arena](/skills/arena)）；[show-me-your-work](/skills/show-me-your-work)（决策记录）。
- 它引用的原则最多：[prove-it-works](/principles/prove-it-works)、[never-block-on-the-human](/principles/never-block-on-the-human)、[foundational-thinking](/principles/foundational-thinking)、[laziness-protocol](/principles/laziness-protocol)、[separate-before-serializing-shared-state](/principles/separate-before-serializing-shared-state)、[sequence-verifiable-units](/principles/sequence-verifiable-units)、[encode-lessons-in-structure](/principles/encode-lessons-in-structure)。
- 官方指南 [第 7 章](/guide/07-overnight) 讲了过夜运行时它怎么被触发。

### 运作流程

| 阶段 | 做什么 |
|---|---|
| 开始 | 开 todo 列表，第一项是“读 poteto-mode 的 Principles 一节”，再把各阶段加进去 |
| A 定题 | 说清三件事才开跑：可证伪的完成条件；量化的范围（大概多少单元、多少工作量、摸底时发现的阻碍）；严格程度，宁高勿低。长时间运行之前，先把定题和取舍给操作者看一眼 |
| B 设计工作流 | 拆成能独立合入的原子单元；最不确定的先做；验证工具先于功能，先抓好改动前的基线；单向门决策跑 architect；只沿着天然的接缝并行，每个 worker 独立 worktree；把阶段列表写下来，这就是人要审的东西 |
| C 跑循环 | 每个单元是一次实验：写假设、做最小改动、在真实产物上对照完成条件测量、推进了就留、没推进就回滚。验证每个单元再做下一个 |
| D 留审计记录 | 用 show-me-your-work 记录，每完成一步记一行，不要攒到最后 |
| E 验证并交回 | 在真实产品上（不只是验证工具里）对照完成条件检查整体。反复出现的纠正，固化成关卡、lint、检查或脚本 |

几条容易被忽略的规则：

- 严格程度是“关卡和产物”，不是“更努力一点”。
- 一个结果过得太轻松时，先怀疑观察方法，再怀疑系统。
- 下派的工作要配裁判。worker 钻关卡的空子，就重置并收紧契约；关卡本身错了，用单独的改动修关卡，不要绕过去。
- 结论只有三种：VERIFIED、NOT VERIFIED、INCONCLUSIVE。没有定论不等于通过，负面结果不许藏。
- 设计已经定了的，不要再跑一轮 arena，那是过度工程。

### 一个例子

操作者下班前输入：

```text
/poteto-mode 把 packages/ui 下的组件从 styled-components 迁到 CSS Modules，外观必须和原来完全一样，bug 也要保留。我明早来看。
```

poteto-mode 判断没有剧本能套，路由到 figure-it-out。Agent：

1. **定题。** 完成条件：“所有组件不再导入 styled-components，且 120 张基线截图的像素差为 0。”范围：约 100 个组件，估计 75 小时工作量，摸底发现 5 个组件用了运行时主题插值，需要先定方案。严格程度：高，因为是视觉回归，用户能直接看到。
2. **设计工作流。** 先写截图脚本抓基线；运行时主题插值是单向门，跑 architect，最后选了 CSS 变量；剩下的按目录拆成 8 批，每批一个 worker、一个 worktree；最难的 `Table` 组件第一批做。
3. **跑循环。** 每批迁完跑截图对比。第 3 批有个 worker 交回的截图是空白，主会话检查真实文件发现截图脚本没等字体加载，判为 INCONCLUSIVE，重置这个 worker，单独提一个改动修截图脚本。
4. **留记录。** 每批一行，写进 `decisions.tsv`，因为工作量大，最后提交进 PR。
5. **交回。** 在真实的 Storybook 上再跑一遍全量截图对比，像素差 0。把“截图前等字体加载”固化进截图脚本。

早上的回复包括：设计的阶段列表、为什么选高严格度、决策记录路径、已对照完成条件验证的部分、还没解决的问题（比如有 2 个组件的动画帧截图不稳定，结论是 INCONCLUSIVE）。

### 值得学的地方

1. **先交付工作流，再交付代码。** 阶段列表是人可以审的东西。人花五分钟看一下工作流，比花一小时读几千行 diff 更容易发现方向性错误。
2. **严格程度要落到关卡和产物上。** “认真一点”无法检查，“每批跑像素对比、差值必须为 0”可以。原文明确说严格程度不是“更努力”。
3. **三值结论。** 在 VERIFIED 和 NOT VERIFIED 之外专门留一个 INCONCLUSIVE，并且规定它不算通过。这一条把“没测出问题”和“测过没问题”分开了，正是长时间无人值守任务最容易混淆的地方。

## 中文译文

**Frontmatter**

| 键 | 值 |
|---|---|
| `name` | `figure-it-out` |
| `description` | 在没有更具体的剧本适用时，设计一个可审计的剧本：大规模迁移、雄心勃勃的多部分改动，或者人要离开一阵、回来再审的工作。按任务调整严格程度，跑一个假设循环，并记录决策。用于 `/figure-it-out` 或“figure it out”。 |
| `disable-model-invocation` | `true`（模型不会自动加载这个 skill，只能由斜杠命令或其他 skill 显式调用） |

# Figure it out

当任务匹配不上任何剧本时，设计一个。在写任何代码之前，要交付的是工作流本身：一组阶段，它按任务调整严格程度，运用科学方法，并留下一条人离开一阵回来后能审计的决策记录。

## 开始

开一个 todo 列表，第一项是读 **poteto-mode** skill 的 Principles 一节。然后把下面的各个阶段加成 todo。

## 阶段 A：定题（Frame）

先摸底，再承诺。在你能说清下面几点之前，不要开跑：

- 完成的定义，写成一个可证伪的判定条件（**prove-it-works** 原则 skill）。
- 范围，要量化：大致的单元数和工作量，加上摸底时发现的阻碍。
- 严格程度，偏高地选。单向门和影响范围大的，给得更多。可撤回的低风险步骤，给得更少。严格程度指的是关卡和产物，不是“更努力一点”。

在承诺一次长时间运行之前，先把定题和取舍展示出来。可撤回的工作照常推进（**never-block-on-the-human** 原则 skill），但一次好几个小时的运行，值得设一个检查点。

## 阶段 B：设计工作流

拆成原子的、能各自独立合入的单元。按最不确定的风险优先来排序。脚手架和验证先于功能（**foundational-thinking** 原则 skill）。

- 在动工之前先搭好验证工具，并从改动前的状态抓取基线，让检查读起来是“旧值对新值”。
- 对单向门的设计决策，跑 **architect** skill（它会跑 **arena**）。形状已经很具体的机械性工作，跳过它。对一个已经定下来的设计再跑一轮 arena，是过度工程（**laziness-protocol** 原则 skill）。
- 决定哪些并行铺开。只沿着接缝并行，给每个 worker 它自己的 worktree 或分支（**separate-before-serializing-shared-state** 原则 skill）。不要铺得过开。按 **poteto-mode** skill 的 Subagents 一节，按活儿给每个子代理选推理档位。
- 把设计好的阶段列表写下来。人要审的就是这份列表。

然后执行这个设计。把它的步骤作为具体条目，加到 todo 列表里阶段 C 和阶段 D 两项之间。每一步都按阶段 C 的循环纪律来跑，并把阶段 D 的记录穿插其中，每完成一步记一行，而不是把整条记录攒到最后。

## 阶段 C：跑循环

每个单元都是一次实验。写出假设，做最小的改动，在真实产物上对照判定条件测量，推进了就保留，没推进就回滚。运用 **sequence-verifiable-units** 原则 skill，验证完一个单元再开始下一个，而不是把检查攒到最后一起做。

- 通过检查产物来验证，绝不靠自我汇报。一个结果过得太轻松时，先怀疑观察方法，再怀疑系统。
- 下派的工作要配一个裁判。如果某个 worker 钻关卡的空子，重置它，并加固契约。如果关卡本身错了，用一个单独的改动修好关卡，而不是绕过它。
- 结论是 VERIFIED（已验证）、NOT VERIFIED（未通过验证）或 INCONCLUSIVE（无定论）。无定论不是通过。不要藏起负面结果。

## 阶段 D：留下审计记录

通过 **show-me-your-work** skill 记录这次运行。figure-it-out 的工作通常够有野心，值得把记录提交进去，让评审者能在 PR 里读到。记录加上 diff，就是让人回来后能信任这份工作的东西。

## 阶段 E：验证并交回

在真实产品上，而不只是在验证工具里，对照阶段 A 的判定条件检查整体。把任何反复出现的纠正固化成一个关卡、一条 lint 规则、一项检查或一个脚本（**encode-lessons-in-structure** 原则 skill）。

**回复：** 你设计的剧本，严格程度及其理由，决策记录的路径，已对照判定条件验证了什么，以及还有什么没解决。

## 英文原文

::: details 展开英文原文（skills/figure-it-out/SKILL.md）
<<< @/upstream/skills/figure-it-out/SKILL.md{md}
:::
