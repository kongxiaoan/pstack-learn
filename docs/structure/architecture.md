---
title: 架构设计
---

# 架构设计：四层与规则传递

> pstack 的核心是一个分层的规则体系：入口只管分派，剧本只管步骤，工具 skill 只管一件事，原则只管一个判断。再加上一套机制，保证这些规则能传到每一个子代理手里。

## 四层结构

```text
第 1 层  入口      poteto-mode/SKILL.md
         “遇到 X 就用 Y”的触发规则、原则索引、自主权、模型选择
   │
   │  看任务属于哪类，挑一个剧本
   ▼
第 2 层  剧本      poteto-mode/playbooks/*.md（22 个）
         某类活的标准步骤，先原样抄进 todo 列表再照做
   │
   │  某一步需要时，指名调用
   ▼
第 3 层  工具 skill（35 个）
         how、why、architect、arena、swarm、interrogate、unslop……
   │
   │  做判断时引用
   ▼
第 4 层  原则      principle-*/SKILL.md（24 条）
         每条几行字，入口里只有一句话索引，用到才读全文
```

每一层只回答一个问题：

| 层 | 回答的问题 | 例子 |
|---|---|---|
| 入口 | 这件事该走哪条路？ | “要写代码 → 先说清数据结构；跨函数边界 → 调 `architect`” |
| 剧本 | 这条路分几步走？ | bug-fix：复现 → 二分找原因 → 计划修复 → 验证 → 排提交 → 开 PR |
| 工具 skill | 这一步具体怎么做？ | arena：出题 → 并行做 → 交叉裁判 → 挑底子 → 嫁接 → 验证 |
| 原则 | 拿不准的时候按什么判断？ | laziness-protocol：选最小的改动 |

### 为什么要分层

拿一个反例来对比。假设把所有规则都写进一份 3000 行的 `AGENTS.md`：

- Agent 每次都要读完 3000 行，上下文被占掉一大块，真正的代码反而放不下；
- 修 bug 时，“写 PR 描述的格式”“多模型比稿的步骤”这些无关内容也挤在里面，干扰判断；
- 同一条规则（比如“验证要对着真东西”）可能在好几处出现，改一处忘一处。

分层以后：

- **按需加载。** 入口只有 110 行。剧本走到哪一步需要什么，再去读对应的 skill。原则也是用到才读。这就是 [guard-the-context-window](/principles/guard-the-context-window) 这条原则。
- **一条规则只写一处。** “验证要对着真东西”只写在 [prove-it-works](/principles/prove-it-works) 里，剧本里写“用 prove-it-works 验证”，不重复正文。
- **可以单独用。** 每个工具 skill 都能直接用 `/名字` 调用，不一定非要走入口。比如只想让几个模型来挑一个 diff 的毛病，直接 `/interrogate` 就行。

## 入口怎么分派

入口文件 [poteto-mode](/entry/poteto-mode) 的主体是一串“触发 → 动作”：

```text
第一条消息      → 复述用户目标和最小改动，然后开干
要写代码        → 先说清数据结构
跨函数边界      → architect
并行铺开        → swarm
多方案比稿      → arena
设计有争议      → interrogate
写任何文字      → unslop
写文档/PR/提交  → technical-writing
评审前          → no-comments
测出一个数字    → benchmark-checklist
盯 PR 状态      → babysit 剧本
合入一整个 PR 栈 → shipping 剧本
长时间无人值守   → show-me-your-work
```

然后是剧本路由：把任务对上 22 个剧本里的一个，打开 `playbooks/<名字>.md`，**先把步骤原样抄进 todo 列表**。对不上任何剧本，或者任务很大、跨很多模块、要无人值守跑很久，就交给 [figure-it-out](/skills/figure-it-out)，让它当场设计一个剧本。

“先抄进 todo 列表”这个要求很关键。Agent 一旦开始干活，很容易被眼前的细节带走，跳过后面的步骤。步骤写在 todo 列表里，它每做完一步都要勾掉，跳步就会很显眼，人也能随时看到进度。

## 原则怎么被使用

入口里的原则索引是这样写的：

> **Laziness Protocol.** Refactoring, sizing a diff, or tempted to add abstractions, layers, or signal threading. Bias to deletion and the smallest change that solves the problem.

每条只有两部分：**什么时候适用**，**一句话要点**。正文在 `principle-laziness-protocol/SKILL.md` 里。

使用规则有两条：

1. 真要用某条原则时，必须读它的叶子文件全文。
2. 回复里要点名“哪条原则影响了哪个决定”，而且**只能引用这次会话里真读过的原则**。

第二条是防止 Agent 拿原则名装样子：说“根据 Laziness Protocol，我做了最小改动”很容易，但如果它根本没读过那个文件，这句话就没有分量。

## 规则怎么传给子代理

这是整个架构里最容易被忽略、也最值得学的部分。

### 问题

主会话加载了 `/poteto-mode`，知道所有规则。但它派出去的子代理是一个全新的 Agent，什么都不知道。更麻烦的是：

- pstack 的 skill 都关掉了自动加载，子代理的 skill 列表里看不到它们；
- 子代理只拿到主会话写的一段任务说明，不知道 pstack 装在哪。

如果不处理，子代理就会按自己的默认习惯干活，前面的规则全部白费。

### 解法：两个文件 + 一个约定

```text
主会话（读过 poteto-mode）
  │
  │  派子代理时，启动指令第一行固定写：
  │  "Read <path>/worker.md before anything else."
  │  并附上 poteto-mode/SKILL.md 的绝对路径
  ▼
poteto-agent（子代理）
  │  1. 读 worker.md：被派出去的代理都要遵守的守则
  │  2. 读 poteto-mode/SKILL.md 全文：完整的风格和原则索引
  │     没拿到路径？按后缀在磁盘上搜，多份取 version 最高的
  │  3. 用到哪条原则，读哪条的叶子文件
  │
  │  它再派子代理时，第一行同样写 "Read <path>/worker.md ..."
  ▼
孙代理 ……
```

- **[worker.md](/agents/worker)** 是“员工守则”，十条左右的硬规则：启动指令给的验收标准就是全部标准，不准自己加关卡；不准向人提问，能撤回的事自己选；PR 开成可评审状态，不开草稿；PR 正文不超过 40 行，按固定标题排序……
- **[poteto-agent](/agents/poteto-agent)** 是子代理的定义，正文只有一段：说明自己是被派出来的，先去读 poteto-mode 全文。

规则只有一份，放在 `poteto-mode` 和 `worker.md` 里。子代理定义只负责“指路”，不复制规则。这样改规则时只改一处。

### 一个踩过的坑：谁来跑剧本

poteto-agent 最早的描述是“`/poteto-mode` 的路由目标”。结果主会话收到 `/poteto-mode` 后，就派一个 poteto-agent 去跑整个剧本。

问题是**嵌套的子代理没有 Task 工具**，它没法再派子代理，剧本里要调用的 `how`、`why`、Comment Sicko、写代码的子代理统统派不出去。它的 todo 列表也传不回主会话。实际记录是：5 次 `todo_write` 全部失败，Task 调用 0 次。

修复办法是把角色反过来：**收到 `/poteto-mode` 的主会话自己跑剧本**，poteto-agent 只当被派出去的那一方。详细经过见 [poteto-agent](/agents/poteto-agent)。

这件事说明了一个通用道理：**设计多代理流程时，需要派子代理的编排工作必须放在最外层的会话里。**

## 模型怎么分配

pstack 给不同的活分配不同的模型和推理档位，配置写在 `~/.cursor/rules/pstack-models.mdc`（Claude Code 里是 `~/.claude/rules/pstack-models.md`），由 [setup-pstack](/skills/setup-pstack) 生成：

```text
feature, refactoring: claude-opus-5-5-xhigh-fast
bug-fix: claude-opus-5-5-xhigh-fast
perf-issue: claude-opus-5-5-xhigh-fast
hillclimb: claude-opus-5-5-xhigh-fast
judgment and prose: claude-opus-5-5-xhigh-fast
arena runners: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
arena cross-judge pool: claude-opus-5-5-high-fast, gemini-4-neon-xhigh
swarm workers: claude-opus-5-5-high-fast
interrogate reviewers: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh
```

几条规则：

- **写代码、写文字、做判断**默认用 Opus 5.5 的最高档 xhigh。
- **机械的小改动**和**验证**用低一档的 high。
- **评审组和比稿组**用三个不同厂商的模型各占一席，看问题的角度不同。
- **裁判必须和主会话不是同一个厂商**。Fable 和 Opus 都算 Claude，所以 Claude 主会话的裁判要用 Gemini。避免模型偏爱自己家写的东西。
- **任何角色都不超过 xhigh。**
- **Fable 5.2 是例外**：评审组之外，只有用户点名要用，或者同一份任务说明用 Opus 跑了两次都没通过检查时，才换 Fable 上。光是“任务难”不算理由。
- 推理档位可以按任务调：最难、最微妙的活往上调一档（不超过 xhigh），判断类往下调一档，例行的活往下调两档。

## 自主权边界

入口里有一节专门讲 Agent 什么时候可以自己做主：

| 情况 | 怎么做 |
|---|---|
| 可以撤回的工作，以及团队聊天、更新工单、启动评测这类外部动作 | 直接做，不问 |
| 强推共享分支、部署、删数据、给客户发消息 | **必须停下来** |
| 用户说“别停”“我去睡了”“一直跑到完” | 一直跑下去 |
| 被问“要不要做 X”或者被邀请加需求 | 给出真实判断，该拒绝就拒绝，不默认附和 |

最后一条很有意思：**“No is an acceptable answer.”** 很多 Agent 的毛病是用户说什么都说好。pstack 明确要求它在不值得做的时候说“这个不值得”。

这套边界比较激进，适合个人或团队内部使用。放到有严格流程的团队里，“外部动作不用问”这一条可能需要收紧。

## 小结

| 设计 | 解决的问题 |
|---|---|
| 四层结构，按需加载 | 上下文被无关规则塞满 |
| 原则只放一句话索引，用到再读 | 原则写得太长没人读，写得太短又不够用 |
| 剧本步骤先抄进 todo 列表 | Agent 跳步 |
| 回复要点名原则，且必须真读过 | Agent 拿原则名装样子 |
| worker.md + poteto-agent + 绝对路径 | 子代理不知道规则 |
| 主会话跑剧本，子代理只干活 | 嵌套子代理不能再派子代理 |
| 按角色分配模型，裁判换厂商 | 成本和质量的平衡；模型偏爱自家输出 |
| 自主权边界 | 既不事事问人，也不闯大祸 |

下一篇 [一次任务的完整旅程](/structure/lifecycle) 用一个具体例子，把这些机制串起来走一遍。
