---
title: 原则总览
---

# 原则总览 <Badge type="info" text="principle-*" />

> pstack 带了 24 条原则，每条是一个很短的 skill，一条规则。你不用去“调用”它们。`/poteto-mode` 在任务开始时读一份一句话的索引，用到哪条才去读那条的完整文件，并在回复里说明是哪条原则改变了哪个决定。

## 原则是怎么被使用的

### 两层结构：一句话索引 + 叶子文件

每条原则都有两份文字：

1. **索引条目**。写在 [`poteto-mode`](/entry/poteto-mode) 的 Principles 一节里，每条一句话，说清楚“什么时候用”和规则的要点。主会话和每个 [`poteto-agent`](/agents/poteto-agent) 子代理都会在开始干活前把 `poteto-mode` 完整读一遍，所以这份索引总是在上下文里。
2. **叶子文件**。`skills/principle-<名字>/SKILL.md`，就是本站每一页翻译的那个文件。它装着完整的规则。`poteto-mode` 要求：要应用某条原则，先把它的叶子文件完整读一遍。

这样分两层，是为了省上下文。24 条规则全文加起来不长，但每次任务都全部载入也没必要。索引够 Agent 判断“这次会碰到哪几条”，碰到了再去读全文。这本身就是 [守住上下文窗口](/principles/guard-the-context-window) 的一个应用。

叶子文件的名字有固定规则：原则标题转成 kebab-case，保留连字符，去掉其他标点，前面加 `principle-`。例如 “Make Operations Idempotent” 对应 `principle-make-operations-idempotent`。唯一的例外是 “Sequence Work into Verifiable Units”，它的 skill 名是 `principle-sequence-verifiable-units`，索引里单独注明了。

### 不会自己加载

每个叶子文件的 frontmatter 都有 `disable-model-invocation: true`。意思是宿主不会因为对话内容“看起来相关”就自动把它加载进来。原则只通过三种途径进入上下文：

- `poteto-mode` 或某个剧本、skill 按名字让 Agent 去读它；
- 用户在对话里说出它的名字，比如 “apply prove it works”；
- 用户直接输入 `/principle-<名字>`，按需加载。

### 回复里要点名，并说出改变了哪个决定

`poteto-mode` 的 Non-negotiables 一节第一段就是关于原则的：

- 回复里要点名每一条影响了决定的原则，以及它具体改变了哪个选择。
- 只能引用这次会话里真的读过叶子文件的原则。

第二条防的是“贴标签”：Agent 在回复末尾列一串原则名，看起来很严谨，其实一条都没读过、没用过。[指南的原则一页](/guide/08-principles) 说得更直白：只引用原则、背后没有被改变的决定，说明 Agent 只是说出了规则的名字，并没有应用它。

一个合格的引用长这样：

```text
Prove It Works：没有拿“tsc 通过”当完成依据，改为跑了一遍真实导出，贴出前后行数 60000 / 60000。
Laziness Protocol：复用了已有的 where 参数，没有新建 OrderFilterBuilder。
```

### 原则名是一套给人用的词汇

对用户来说，原则名最大的用处是掌舵。因为 Agent 已经读过索引，一个名字就能指向一条完整的规则，比写一段指令更准：

```text
use subtract before you add. delete the obsolete adapters first, then design what's left.
```

```text
apply prove it works. run the real import flow and show me the written records.
```

这也是为什么本站保留每条原则的英文原名：在对话里，直接说英文名最可靠。

### 其他 skill 和剧本也按名字引用它们

原则不只是 `poteto-mode` 在用。剧本和 skill 在关键步骤上直接点名原则，例如 [Bug fix 剧本](/playbooks/bug-fix) 把“先失败的测试、再修复”称为 [把工作排成可验证的单元](/principles/sequence-verifiable-units) 的标准范例；[`arena`](/skills/arena) 用 [先拆开，再串行化共享状态](/principles/separate-before-serializing-shared-state) 给每个候选一个独立的 worktree；[`figure-it-out`](/skills/figure-it-out) 的每个阶段都挂着一两条原则。叶子文件独立存在，就是为了让这些引用有一个确定的落点。

### 读叶子文件时要注意

叶子文件都很短，有几条的正文甚至没有重复主规则，只写了补充条款，比如 [把教训写进结构](/principles/encode-lessons-in-structure)、[穷尽设计空间](/principles/exhaust-the-design-space)、[守住上下文窗口](/principles/guard-the-context-window)、[先迁调用方，再删旧 API](/principles/migrate-callers-then-delete-legacy-apis)。读这几条时，要把 frontmatter 的 `description`、`poteto-mode` 的索引条目和正文合起来看。本站每页的导读都会指出这一点。

## 24 条原则

分组和触发场景按 `poteto-mode` 的 Principles 一节整理。“触发场景”一栏是索引条目的意译。

### Core（核心）

决定做多少、什么时候重新想设计。

| 原则 | 原名 | 触发场景与要点 |
|---|---|---|
| [懒惰协议](/principles/laziness-protocol) | Laziness Protocol | 重构、掂量 diff 大小，或想加抽象、加层、层层传参时。偏向删除，偏向能解决问题的最小改动。 |
| [地基思维](/principles/foundational-thinking) | Foundational Thinking | 写逻辑之前：核心类型和数据结构、脚手架和功能的先后、并发参与者共享什么。 |
| [从第一性原理重新设计](/principles/redesign-from-first-principles) | Redesign from First Principles | 把新需求整合进已有设计时。当它从第一天起就是基础那样重新设计。 |
| [质疑前提](/principles/attack-the-premise) | Attack the Premise | 两个以上共享同一前提的修复在同一道关卡前失败时。先写下前提并直接检验，再写下一个修复。 |
| [先减后加](/principles/subtract-before-you-add) | Subtract Before You Add | 安排新增、重构或重写的先后时。先去掉无用的部分，再在更简单的基础上构建。 |
| [减轻读者负担](/principles/minimize-reader-load) | Minimize Reader Load | 审查或塑造难以追踪的代码时。数层数和隐藏状态，压平只有一个调用方的包装层，缩小可变范围。 |
| [面向终态执行](/principles/outcome-oriented-execution) | Outcome-Oriented Execution | 有明确阶段边界的计划内重写和迁移。直奔目标架构，不保留一次性的兼容状态。 |
| [体验优先](/principles/experience-first) | Experience First | 产品、UX 或功能范围的取舍。选用户的愉悦，不选实现的方便。 |
| [穷尽设计空间](/principles/exhaust-the-design-space) | Exhaust the Design Space | 没有先例的新交互或架构决策。先做 2 到 3 个竞争原型，比较后再定。 |
| [造杠杆](/principles/build-the-lever) | Build the Lever | 任何不简单的工作。造一个完成它或证明它的工具（codemod、脚本、生成器），不手工做。工具就是评审者可以重跑的产物。 |

### Architecture（架构）

决定状态、校验和兼容性放在哪里。

| 原则 | 原名 | 触发场景与要点 |
|---|---|---|
| [为领域建模](/principles/model-the-domain) | Model the Domain | 写有状态的逻辑，或代码分支很多、在多个文件里重复同一个形状假设时。用结构（状态机、类型化模型、表或注册表、reducer、边界、合适的集合）编码领域，不用散落的条件判断。 |
| [边界纪律](/principles/boundary-discipline) | Boundary Discipline | 接校验、错误处理或框架适配层时。防御放在系统边界，内部信任类型，业务逻辑保持纯函数。 |
| [类型系统纪律](/principles/type-system-discipline) | Type System Discipline | 在任何类型化语言里设计类型或签名时。让非法状态无法表示，给原始类型打品牌，在边界上解析外部数据。 |
| [让操作幂等](/principles/make-operations-idempotent) | Make Operations Idempotent | 设计会在崩溃和重试中运行的命令、生命周期步骤或循环时。收敛到同一个终态。 |
| [先迁调用方，再删旧 API](/principles/migrate-callers-then-delete-legacy-apis) | Migrate Callers Then Delete Legacy APIs | 引入新的内部 API、旧调用方还在时。迁移和删除在同一波里完成。 |
| [先拆开，再串行化共享状态](/principles/separate-before-serializing-shared-state) | Separate Before Serializing Shared State | 并发的参与者可能写同一个文件、分支、key 或对象时。先消除共享。 |

### Verification（验证）

决定什么算证据。

| 原则 | 原名 | 触发场景与要点 |
|---|---|---|
| [证明它能用](/principles/prove-it-works) | Prove It Works | 任务完成后、宣布完成前。对着真实产物验证，不用代理指标，也不拿“能编译”当证据。 |
| [修根因](/principles/fix-root-causes) | Fix Root Causes | 调试时。把每个症状追回到系统第一次出错的地方，在那里修。只有当防御处理的状态合法时，防御才算修复。 |
| [把工作排成可验证的单元](/principles/sequence-verifiable-units) | Sequence Work into Verifiable Units | 多步骤工作（批量清扫、迁移、一连串相似修改），以及怎么叠提交和 PR。拆成小单元，每个以检查结束，验证完再做下一个，交付顺序要能自证。 |
| [测行为，不测实现](/principles/test-behavior-not-implementation) | Test Behavior, Not Implementation | 写、改或保留测试时。断言使用者能观察到的东西，行为坏了就失败，只改内部时照样通过。 |
| [解释这个数字](/principles/explain-the-number) | Explain the Number | 测量之前，以及相信、汇报或依据一个测出的数字（加速比、回归、吞吐、延迟、评测结果）行动之前。找出限制它的因素，排除它测的是别的东西。 |

### Delegation（委派）

让并行的工作保持清醒。

| 原则 | 原名 | 触发场景与要点 |
|---|---|---|
| [守住上下文窗口](/principles/guard-the-context-window) | Guard the Context Window | 上下文快满时：大段输出、长文件、反复读取、规划并行铺开。大块内容交给子代理，主线程只留摘要。 |
| [别干等人](/principles/never-block-on-the-human) | Never Block on the Human | 在可撤回的工作上想问“要不要做 X？”时。直接做，给出结果，让人来纠偏。 |

### Meta（元）

改进这套系统本身。

| 原则 | 原名 | 触发场景与要点 |
|---|---|---|
| [把教训写进结构](/principles/encode-lessons-in-structure) | Encode Lessons in Structure | 发现自己第二次写同一条指令时。把它做成 lint、元数据标记、运行时检查或脚本，不再加文字。 |

## 怎么读这一部分

不用背。先扫一遍上面的表，知道有哪些名字。之后在实际使用中，每当发现 Agent 做了某件事、而某条原则本可以防止它时，回来读那一页。每页的导读都有一组“违反 vs 遵守”的对照和一个具体场景，译文部分是原文的逐句翻译。

几组值得对照着读的原则：

- [懒惰协议](/principles/laziness-protocol)、[先减后加](/principles/subtract-before-you-add)、[减轻读者负担](/principles/minimize-reader-load)：合起来是 pstack 对“简单”的定义。
- [地基思维](/principles/foundational-thinking) 和 [体验优先](/principles/experience-first)：一个管顺序，一个管目标，原文专门写了分工。
- [边界纪律](/principles/boundary-discipline)、[类型系统纪律](/principles/type-system-discipline)、[为领域建模](/principles/model-the-domain)：在哪里检查，检查后得到什么类型，类型怎样排除非法状态。
- [修根因](/principles/fix-root-causes) 和 [质疑前提](/principles/attack-the-premise)：一个往回追，一个怀疑追的方向。
- [面向终态执行](/principles/outcome-oriented-execution) 和 [把工作排成可验证的单元](/principles/sequence-verifiable-units)：前者允许迁移中途有计划的破坏，后者要求每个单元以检查结束，两者靠“检查范围”协调。
