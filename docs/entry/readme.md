---
title: README 译文
---

# pstack 的 README <Badge type="info" text="README.md" />

> pstack 仓库的首页说明：作者为什么做它，怎么装，从哪两个命令开始，全部 skill、剧本、原则的速查表。第一次接触 pstack，先读这一页。

## 导读

### 它解决什么问题

README 是 pstack 的门面，也是作者 poteto 的宣言。它要回答三个问题：

1. **为什么要有 pstack。** 作者的判断是：AI 写了太多糙活。她不想像“二十个糙活艺术家组成的团队”那样交付。只有产量没有质量，不是目标。想快，先要深。
2. **怎么开始。** 答案只有两步：跑 `/setup-pstack` 选模型，然后用 `/poteto-mode` 干活。其他 skill 都是情境性的，`poteto-mode` 会在需要时替你调用。
3. **有什么。** 22 个剧本、36 个 skill、24 条原则，各有一张速查表，都收在折叠块里。

### 在 pstack 里的位置

- 它是用户的入口，Agent 不会主动读它。但 [poteto-help](/skills/poteto-help) 在帮新手选 skill 时会用到这些表。
- 它指向两个最重要的地方：[setup-pstack](/skills/setup-pstack) 和 [poteto-mode](/entry/poteto-mode)。想从头学，[pstack 指南](/guide/) 会带你走完第一个真实任务。
- 在 Claude Code 里用，看安装一节和 [Claude Code 适配](/entry/harness-claude-code)。

### 读的时候抓住这几点

- **主张“少写，但写好”。** README 明说 pstack 的目标不是最大化代码行数，恰恰相反。这个主张贯穿所有原则，比如[懒惰协议](/principles/laziness-protocol)和[先减后加](/principles/subtract-before-you-add)。
- **“放心地并行”。** 作者的逻辑是：单个 Agent 写的代码能信任、能验证，你才敢同时开多个 Agent。严谨是并行的前提，不是并行的代价。
- **多模型。** 默认配置里，写代码、写文字、做判断走 Opus 5.5 xhigh；评审小组是 Fable 5.2、Opus 5.5、Gemini 4 Neon 各一席。Fable 5.2 在小组之外只在你点名、或者 Opus 5.5 两次失败之后才用。细节见 [poteto-mode 的子代理一节](/entry/poteto-mode)。
- **不做计划 skill。** 作者的原话是“我不相信计划，最好的规格就是代码”。想做计划可以，`poteto-mode` 有 Multi-phase plan 剧本，但不是默认。
- **做成你自己的。** `/automate-me` 会从你的对话记录里提炼出一个 `你的名字-mode` skill，底层仍然路由到 pstack。

### 一个例子：新人的第一个小时

一位前端工程师刚装好 pstack：

1. 在 Cursor 里输入 `/setup-pstack`。它检测出账号能用的模型，问你选哪个预算（`large`、`medium`、`small`），写出 `~/.cursor/rules/pstack-models.mdc`。
2. 打开一个真实的 bug。从 `/` 菜单选 `/poteto-mode`，然后输入：“订单页的金额偶尔显示成 NaN。先复现，再修，再验证。”
3. `poteto-mode` 匹配到 Bug fix 剧本，把步骤抄进 todo 列表，开始复现。
4. 想让它跨多轮对话一直保持 poteto 模式，就在 `/` 菜单选中后按 option+enter（Mac）或 alt+enter（Windows），把它变成自定义模式。
5. 不确定该用哪个 skill 时，输入 `/poteto-help`。

## 中文译文

# pstack

我是 [poteto](https://x.com/poteto)。我不是什么总裁或 CEO，但我在 Meta、Netflix 和 Cursor 经手过几百万行代码。我也在 React 核心团队，帮忙构建和维护 React Compiler。

越来越多人觉得 AI 写了太多糙活代码。我同意。我不想像一个由二十个糙活艺术家组成的团队那样交付。没有质量的产量不是我追求的目标。想快，先要深。

**pstack 是我的答案。** 这些就是我每天在 Cursor 用来交付高质量代码的 skill。它把 Cursor 变成一个真正的工程团队。目标不是最大化代码行数，其实恰恰相反。pstack 帮你写更少、但质量更高的代码。

**pstack 让你放心地并行。** 当你能在一个 Agent 上做深，并且信任它写出好的、可验证的代码，你才真的能放心地并行。用 `poteto-mode` 启动多个 Agent，相信它们会在工作中应用严格的工程原则。

**Cursor 让你兼得所有好处。** 每个前沿模型都有自己的长处和短处。pstack 配任何模型都能用。实际上，我的很多 skill 用的就是多模型工作流，好利用每个模型独特的长处。

fork 它。改进它。把它变成你自己的。欢迎提 PR。

## 安装

```bash
/add-plugin pstack
```

在 Claude Code 里：

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

Claude Code 对第三方 marketplace 默认关闭自动更新，所以 pstack 会停在你安装的那个版本。要打开自动更新，运行 `/plugin`，打开 **marketplaces** 标签页，选中 `cursor-plugins`，选择 **enable auto-update**。想手动更新一次，运行 `claude plugin update pstack@cursor-plugins`。

Claude Code 会给插件的命令和代理加前缀，所以 `/poteto-mode` 是 `/pstack:poteto-mode`。[Claude Code 适配器](/entry/harness-claude-code)负责换算其他所有 Cursor 名字。在 Claude Code 里，`/pstack:setup-pstack` 会把你的模型选择写到 `~/.claude/rules/pstack-models.md`；需要 Cursor 独有功能（比如 Bugbot 或 Automations）的步骤会被跳过，并附一行说明。

Claude Code 安装的是 pstack 的一份生成副本，包括这份 README 和指南，来自仓库根目录的 [`harness/pstack/`](https://github.com/cursor/plugins/tree/main/harness/pstack)。改了 pstack 之后，在仓库根目录运行 `node scripts/generate-pstack-harness-trees.mjs`，并提交结果。生成副本过期时，CI 会失败。

## 开始使用

两步：

1. 运行 [`/setup-pstack`](/skills/setup-pstack)，选一个推理预算，再选你想用哪些模型。
2. 任何需要严谨的工作，都用 [`/poteto-mode`](/entry/poteto-mode)。

新来的？[pstack 指南](/guide/)会带你走完第一个真实任务，从设置、写提示词，一直到验证和通宵运行。卡住了，或者不确定哪个 skill 合适？问 [`/poteto-help`](/skills/poteto-help)。

就这些。其他 skill 都是看情况用的，mode skill 会在需要时替你调用它们。开箱即用的配置里，写代码的下派（feature、refactoring、bug fix、perf、hillclimb）、写文字和做判断都交给 Opus 5.5 的 xhigh 档，没有哪个角色跑在 xhigh 之上。在评审小组之外，Fable 5.2 只在你点名它、或者同一份任务说明的两次 Opus 5.5 运行都失败之后才运行。默认小组是 Fable 5.2 / Opus 5.5 / Gemini 4 Neon。[`/setup-pstack`](/skills/setup-pstack) 可以改其中任何一项。

## 用法

在任务开始时用 [`/poteto-mode`](/entry/poteto-mode)。它读你的请求，从一组剧本里挑一个，然后在步骤需要时运行其他 skill。

先从 `/` 菜单选中 `/poteto-mode`，再输入你的任务，这样 Cursor 才会把这个 skill 挂到消息上。

### 只管用 [`/poteto-mode`](/entry/poteto-mode)

这个 skill 是主要的快捷方式。只要我需要 Agent 做严谨的工程工作，我就用它。它带了二十二个剧本：

```
/poteto-mode 这个 PR 有个隐蔽的 bug：即使空闲，滚动位置也每 750ms 漂一下。先复现，
再修复并验证。
```

```
/poteto-mode 我去睡了。即使 CI 不稳定，也把这个 PR 栈合进去。我要明早全部合入。
```

<details>
<summary>二十二个剧本</summary>

| 剧本 | 用于 |
|---|---|
| [investigation（调查）](/playbooks/investigation) | 只读的问题。x 是怎么工作的，y 为什么这样做，我们确定吗。 |
| [bug fix（修 bug）](/playbooks/bug-fix) | 复现一个缺陷，找到根因，用运行时证据来修。 |
| [perf（性能）](/playbooks/perf-issue) | 追踪一个测量到的慢，对照基线改进它。 |
| [hillclimb（爬坡）](/playbooks/hillclimb) | 针对一个目标，持续、科学地改进一个指标：循环提出假设，前后测量，每个被接受的改进一个 commit。 |
| [runtime forensics（运行时取证）](/playbooks/runtime-forensics) | 通过插桩诊断一个正在发生的症状（泄漏、空闲时 CPU 空转、画面闪烁）。 |
| [trace forensics（trace 取证）](/playbooks/trace-forensics) | 诊断一个已经抓下来的性能分析产物（cpuprofile、trace、spindump、堆快照）。 |
| [feature（功能）](/playbooks/feature) | 新的或改变的行为，从一个明确的数据形状开始构建。 |
| [refactoring（重构）](/playbooks/refactoring) | 保持行为不变的结构或形状改动。 |
| [prototype（原型）](/playbooks/prototype) | 一个用完就扔的草稿，用来低成本地做出设计或行为上的决定，或者通过观察来解决一个实证上的分歧。 |
| [visual parity（视觉一致）](/playbooks/visual-parity) | 两个实现之间像素级一致的 UI。 |
| [authoring a skill（编写 skill）](/playbooks/authoring-a-skill) | 编写或修改 SKILL.md。 |
| [eval（评测）](/playbooks/eval) | 盲测一个 skill 或提示词的改动如何影响 Agent 行为。 |
| [babysit（盯 PR）](/playbooks/babysit) | 把一个 PR 或一个 PR 栈推到可以合入：冲突、审查线程、CI。 |
| [shipping（合入上线）](/playbooks/shipping) | 独立验证一个全绿的 PR 栈，然后把连续的、已验证的那一段从下往上合入，默认通过 GitHub，Origin 可用时通过 Origin。 |
| [autonomous run（自主运行）](/playbooks/autonomous-run) | 不停顿地把一个长任务推到完成。 |
| [autopilot-full](/playbooks/autopilot-full) | 把互相独立的 PR 推到合入，每个 PR 一个负责人。一个 swarm（蜂群）验证每个代码就绪的 head 提交，之后对补丁的每次改动都重新检查一遍。 |
| [autopilot-stack](/playbooks/autopilot-stack) | 不含合入的 autopilot-full。构建并验证 PR，交给操作者审查和合入；只有当一个 PR 建立在另一个 PR 之上时，才把它叠上去。 |
| [session pickup（接手会话）](/playbooks/session-pickup) | 恢复或接手之前某个 Agent 进行到一半的工作。 |
| [pause safely（安全暂停）](/playbooks/pause-safely) | 干净地暂停进行中的工作，以便以后恢复。 |
| [multi-phase plan（多阶段计划）](/playbooks/multi-phase-plan) | 跨多个阶段或多个叠起来的 PR 的工作。 |
| [worktree cleanup（清理 worktree）](/playbooks/worktree-cleanup) | 回收磁盘空间：清理已合入或已放弃的 worktree，以及过期的 iOS 模拟器，带安全关卡。 |
| [opening a pr（开 PR）](/playbooks/opening-a-pr) | 用小而有序的 commit 开一个可审的 PR，标题用 Conventional Commits 格式，正文是简报风格。每个其他剧本的最后都会调用它。 |

</details>



被调用时，它会：

1. 把你的任务匹配到一个[剧本](https://github.com/cursor/plugins/tree/main/pstack/skills/poteto-mode/playbooks)，打开一个 todo 列表，前几项就是这个剧本的步骤，原样抄过来。
2. 在步骤触发时，路由到其他 skill。
3. 写出去 AI 腔的回复，既照顾使用者，也照顾维护者。

完整的规则和剧本在 [`skills/poteto-mode/SKILL.md`](/entry/poteto-mode)。

想让 [`/poteto-mode`](/entry/poteto-mode) 跨多轮对话一直生效，在 `/` 菜单里选中它，然后按 option+enter（Mac）或 alt+enter（Windows），而不是 enter。这会把它变成一个[自定义模式](https://cursor.com/docs/skills#using-a-skill-as-a-custom-mode)，Cursor 在 agents 窗口和 CLI 里都支持。在你退出这个模式之前，它每一轮都留在上下文里。直接按 enter，只会把它挂到这一条消息上。

[`/poteto-mode`](/entry/poteto-mode) 和 Cursor 的 `/loop` 命令配合得非常好。你可以让 Cursor 连续工作好几个小时，而不牺牲严谨。

## skill

[`/poteto-mode`](/entry/poteto-mode) 会在步骤需要时替你运行其中大部分（`why`、`architect`、`arena`、`swarm`、`interrogate`、`unslop`、`no-comments`、`technical-writing`、`tdd`，以及各条原则）。下面这张表是给你想直接用某一个的时候：

```
/how 我们是怎么取消运行的？逐个查要取消的运行时，有没有 n+1 问题？
```

```
/interrogate 审一下这个 PR。
```

<details>
<summary>全部 skill</summary>

| skill | 什么时候用 |
|---|---|
| [`/poteto-mode`](/entry/poteto-mode) | 任何不简单的任务的默认入口。 |
| [`/poteto-help`](/skills/poteto-help) | 你刚接触 pstack，或者不确定哪个 skill、剧本或原则合适。它先弄清你想做什么，回答那一部分，再给你一句可以直接输入的提示词。只在你输入 `/poteto-help` 时运行。 |
| [`/in-your-own-words`](/skills/in-your-own-words) | 你想让 Agent 在开始之前，先把你的目标和问题复述给你听。只在你输入 `/in-your-own-words` 时运行。 |
| [`/sharpen`](/skills/sharpen) | 你想在发出提示词之前把它改得更深，而不是更长：一位顶尖专业人士会做哪些你没要求的事，他们会从什么原始材料入手，用什么方法和工具，以及用什么外部检查确认结果是对的。它交回改写后的提示词，这份提示词会要求 Agent 对任何实验能解决的选择做原型，把产品和偏好上的选择留给你。它不做任务本身。只在你输入 `/sharpen` 时运行。 |
| [`/reframe`](/skills/reframe) | 你说不清自己在做什么，所以没法清楚地向 Agent 提要求。它从你的文件和你自己的话出发。如果这些描述可能对应不止一个问题，它会列出两三个可能，附上区分每个的标志，并挑出最可能的那个。然后给出 8 到 12 个专业术语，按它们会在多大程度上改变你要做的东西排序，每个都对应到你描述里的某一部分，以及一个它核实过链接的真实项目。它从两三个用别的名字解决过同一个问题的相邻领域借术语，说明每个类比在哪里不成立，然后用新词改写你的描述。只在你输入 `/reframe` 时运行。 |
| [`/how`](/skills/how) | 你想要一份某个子系统如何工作的讲解。 |
| [`/why`](/skills/why) | 你想知道某样东西为什么这样做。它从记录而不是代码中找答案：引入它的 commit 和 PR 讨论，以及之后的每次改动；那条线索单薄时，再找其他来源。它引用作者写过的话，标出自己的推断，并说明记录回答不了什么。 |
| [`/recall`](/skills/recall) | 你在开始或恢复工作，想从自己的聊天历史和共享记录里，把某个话题最近的上下文重建出来，交回一份精炼的当前状态简报。 |
| [`/ketchup`](/skills/ketchup) | 你想知道自从你上一条消息之后，这个对话里变了什么，用平实的话和小图示说明；所有等你处理的事项都列出来，并且只看这条回复就能做决定，哪怕回复因此变长。 |
| [`/ketchup-video`](/skills/ketchup-video) | 你想把 `/ketchup` 的进度汇总做成一段带字幕的幻灯片短视频，等你决定的事项以文字列在下面。 |
| [`/blast-radius`](/skills/blast-radius) | 你有一个看起来很小的改动，想知道它还可能弄坏什么，而让它安全的那个事实，要靠跑代码证明，而不是靠断言。 |
| [`/architect`](/skills/architect) | 你要写跨函数边界的代码，想先把调用方的用法、类型和模块形状定下来。 |
| [`/arena`](/skills/arena) | 你想对同一件事并行做 N 次尝试，然后挑出每个里最好的部分。 |
| [`/swarm`](/skills/swarm) | 你想让 N 个并行的 worker 处理不同的切片或比赛，然后汇总成一份报告。 |
| [`/interrogate`](/skills/interrogate) | 你有一个 diff，想让不同的模型来试着弄坏它，只保留跑出来能证明的发现。 |
| [`/automate-me`](/skills/automate-me) | 你想要自己的 `-mode` skill，从你实际的工作方式里起草出来。 |
| [`/make-bot-ui`](/skills/make-bot-ui) | 你想要一个页面或仪表盘，上面的按钮通过 webhook 唤醒一个 Grok Bot，包括发送方密钥的交接和 Tailscale。 |
| [`/setup-pstack`](/skills/setup-pstack) | 你想选 pstack 每个角色用哪个模型。它检测你的模型，并写一条配置规则。 |
| [`/reflect`](/skills/reflect) | 一个长任务合入了，你想把这套做法沉淀成一次 skill 修改。 |
| [`/correct`](/skills/correct) | 你一直在为同样的错误纠正 Agent。它从历史里挖出错误的类别，在能起作用的最高层修掉每一类（先架构，然后类型、lint 和 CI，然后测试，文档放最后），并维护一张表，把每条规则和执行它的东西对应起来。 |
| [`/no-prose`](/skills/no-prose) | 你想削减面向 Agent 的 markdown 冗余。它盘点文档、规则和 skill，把可以强制执行的说法换成代码、类型、lint 或测试，删掉死文字，再把盲测消融（blinded ablation）中没通过的剩余文字也去掉。 |
| [`/teach`](/skills/teach) | 你想真正理解一个改动或子系统，而不只是要一份摘要。它同时跑 how 和 why，编织成一份平实的讲解，一张图一张图地搭起来。 |
| [`/tdd`](/skills/tdd) | 你在修 bug，而且有一条便宜的本地测试路径。先写失败的测试，再修。 |
| [`/benchmark-checklist`](/skills/benchmark-checklist) | 你跑了一个基准测试，或者测出了一个加速或回退。在你汇报或依据它行动之前，它会审查这个数字（瓶颈、调优、误差、重复运行、端到端的相关性）。 |
| [`/no-comments`](/skills/no-comments) | 送审前清掉注释；它会派出 Comment Sicko，修复被接受的发现，并为声称存在的约束提供编码方案。 |
| [`/typescript-best-practices`](/skills/typescript-best-practices) | 你在读或改 TypeScript。它用具体语法落实类型系统纪律这条原则。 |
| [`/figure-it-out`](/skills/figure-it-out) | 没有随附的剧本合适。它为这个任务设计一个严谨、可审计的剧本。 |
| [`/show-me-your-work`](/skills/show-me-your-work) | 你想要一条可以审查的决策记录。它把决策记到一个你可以提交的 tsv 里。 |
| [`/create-verification-skill`](/skills/create-verification-skill) | 你的项目没有可以用脚本证明应用行为的办法。它生成一个项目本地的 verify skill，带一份功能地图，适用于任何语言或平台。 |
| [`/maintain-verification-skill`](/skills/maintain-verification-skill) | 你的 verify skill 的功能地图和应用对不上了。先从源码扫一轮，再实际跑一遍，最多一个 PR 的已证实修正。 |
| [`/create-formal-verification-skill`](/skills/create-formal-verification-skill) | 测试够不到会让竞态、重试、状态机、解析器或不安全代码出错的情况。它用合适的工具验证一条性质，并生成一个项目本地的 skill，每次改动都重新检查。 |
| [`/maintain-formal-verification-skill`](/skills/maintain-formal-verification-skill) | 你的形式化验证覆盖的代码，自上次检查以来改过了。它更新模型、测试框架或性质以匹配代码，重新运行，并说明每个失败是验证本身跑偏了，还是代码里的 bug。 |
| [`/statechart`](/skills/statechart) | 负责某个行为或证明的人需要看到它，而不是读规格。它检查一个 TLA+ 模型或 Lean 4 证明，画成 mermaid，标出每处规则违反或未证明的缺口，并给出到达每一处的最短路径。 |
| [`/unslop`](/skills/unslop) | 你在清理文字。去掉 AI 的痕迹。 |
| [`/bro`](/skills/bro) | 你想把上一条消息用平实的人话重新说一遍，不要术语。 |
| [`/technical-writing`](/skills/technical-writing) | 分层的文档标准（Diátaxis + Google 开发者文档风格 + STE + Global English），用于文档、RFC、readme、PR 描述、commit message。 |

</details>



### 示例

大多数时候，我在任务开头输入 [`/poteto-mode`](/entry/poteto-mode)，让它路由到某个剧本。其他 skill 在步骤需要时触发。有几个我会直接用。


<details>
<summary>全部示例</summary>

```
bug fix:           /poteto-mode 这个 PR 有个隐蔽的 bug：即使空闲，滚动位置也每 750ms
                   漂一下。先复现，再修复并验证。
perf:              /poteto-mode 一个大列表加载要一两秒，即使我们做了虚拟化。跑一个 CPU
                   trace，告诉我为什么。
feature:           /poteto-mode 在一个 feature flag 后面做一个小功能。验证它真的能用。
prototype:         /poteto-mode 给 markdown 渲染器做两个原型，好让我们比较。每个原型
                   派一个 Agent。
multi-phase:       /poteto-mode 把这些 skill 作为插件开源。不能泄漏任何内部内容，在临时
                   目录里干活，先给我看依赖图。
overnight run:     /poteto-mode 我去睡了。即使 CI 不稳定，也把这个 PR 栈合进去。我要明早
                   全部合入。
babysit:           /poteto-mode 看看 PR 123。还有没处理完的吗？
visual parity:     /poteto-mode 打开这个 flag 时行间距太高了。第二张图是对的。复现并修复，
                   直到对上。
figure it out:     /poteto-mode 我要离开一会儿。把所有调用方从同步 store 迁移到新的异步
                   store，行为保持完全一致。我回来时要能相信它做对了。
how:               /how 我们是怎么取消运行的？逐个查要取消的运行时，有没有 n+1 问题？
why:               /why 这个 feature flag 为什么还没打开？
architect:         设计这套插桩，要高信号、零误报。先 /architect。
arena:             /arena 把我的提示词原样拿去擂台。我想把它们的方案和你的放在一起比较。
swarm:             /swarm 用每个包自己的 check.sh 检查 packages/ 下的每个包。每个包一个
                   worker。一份报告。
interrogate:       /interrogate 审一下这个 PR。
tdd:               /tdd 实现
unslop:            能把新改的部分去去 AI 腔、收紧一下吗？
reflect:           /reflect 这花的时间太长了。把我们学到的记下来，下次别再重复。
correct:           /correct
no-prose:          /no-prose
show-me-your-work: /show-me-your-work 留一条决策记录，我回来时可以审。
automate-me:       /automate-me
help:              /poteto-help 审这个分支应该用哪个 skill？
```

</details>

## `poteto-agent` 和 Comment Sicko 两个子代理

[`/poteto-mode`](/entry/poteto-mode) 在收到它的那个对话里运行。那个对话拥有剧本、todo 列表和每一次子代理启动。

pstack 还附带了 [`subagent_type: "poteto-agent"`](/agents/poteto-agent)，作为运行期间下派的子代理的包装。它在干任何活之前，先完整读一遍 `poteto-mode`，包括其中的原则索引。用 `generalPurpose` 代替它会跳过这次阅读，导致跑偏。不要启动 `poteto-agent` 来跑剧本本身。

[`/poteto-mode`](/entry/poteto-mode) 和 [`subagent_type: "poteto-agent"`](/agents/poteto-agent) 走同一个包装。

pstack 还附带了 [Comment Sicko](/agents/comment-sicko)，一个只读的注释审查者，类型是 `subagent_type: "comment-sicko"`。通常通过 [`/no-comments`](/skills/no-comments) 调用它，而不是直接调用。

## 原则

二十四个短 skill，每个一条原则。`poteto-mode` 在正文里内联了它们的索引，在任务开始时读这份索引。独立的文件存在，是为了让其他 skill 能按名字引用某条原则，也让索引能指向每条原则的完整规则。

<details>
<summary>全部二十四条原则</summary>

| 原则 | 分组 | 规则 |
|---|---|---|
| [laziness-protocol](/principles/laziness-protocol) | 核心 | 倾向删除，倾向能解决问题的最小改动。 |
| [foundational-thinking](/principles/foundational-thinking) | 核心 | 写逻辑之前用：选核心类型和数据结构，安排先搭脚手架还是先做功能，问清楚并发的参与方共享什么。把数据结构做对，下游代码自然就清楚了。 |
| [redesign-from-first-principles](/principles/redesign-from-first-principles) | 核心 | 重新设计，就当这个需求从第一天起就是基础假设，而不是硬拧上去。 |
| [attack-the-premise](/principles/attack-the-premise) | 核心 | 当两个或更多共享同一前提的修复没过同一道关时用。先把前提写下来，直接测它，再写下一个基于它的修复。 |
| [subtract-before-you-add](/principles/subtract-before-you-add) | 核心 | 先删掉累赘、多余的校验器和桩引用，再在更简单的基础上建。 |
| [minimize-reader-load](/principles/minimize-reader-load) | 核心 | 数一数从问题到答案隔了几层、读者脑子里要记多少隐藏状态；合并只有一个调用方的包装层，缩小可变状态的范围。 |
| [outcome-oriented-execution](/principles/outcome-oriented-execution) | 核心 | 在有明确阶段边界的计划内重写和迁移中用。直奔目标架构；不要用一次性的兼容代码维持平滑的中间状态。 |
| [experience-first](/principles/experience-first) | 核心 | 选让用户满意的，而不是实现起来方便的；宁可少上几个打磨好的功能，也不要多上几个粗糙的。 |
| [exhaust-the-design-space](/principles/exhaust-the-design-space) | 核心 | 做 2 到 3 个互相竞争的原型，并排比较之后再定。 |
| [build-the-lever](/principles/build-the-lever) | 核心 | 用于任何不简单的工作，而不只是批量工作：修改、迁移、分析、检查。造一个能完成它或证明它的工具（codemod、脚本、生成器，或者让子代理遵循的 skill），而不是手工做。这个工具就是审查者可以重跑的成果。 |
| [model-the-domain](/principles/model-the-domain) | 架构 | 把领域编码进一个结构，而不是散落的条件判断。 |
| [boundary-discipline](/principles/boundary-discipline) | 架构 | 把守卫集中在系统边界（CLI、配置、网络、外部 API）；信任内部类型，业务逻辑放在纯函数里。 |
| [type-system-discipline](/principles/type-system-discipline) | 架构 | 让非法状态无法表示，给有语义的基础类型打品牌，在边界处解析外部数据，穷举所有变体，从权威 schema 派生类型。 |
| [make-operations-idempotent](/principles/make-operations-idempotent) | 架构 | 不管之前跑到一半跑了几次，都收敛到同一个最终状态。 |
| [migrate-callers-then-delete-legacy-apis](/principles/migrate-callers-then-delete-legacy-apis) | 架构 | 在同一波里迁移调用方并删掉旧 API，而不是保留兼容层。 |
| [separate-before-serializing-shared-state](/principles/separate-before-serializing-shared-state) | 架构 | 先消除共享；只有当“唯一的共享写入者”是一个真实的不变式时，才从结构上串行化。 |
| [prove-it-works](/principles/prove-it-works) | 验证 | 完成任务之后、宣布完成之前用。对着真实产物验证（运行功能、读实际的值、检查 diff），而不是替代品、自我汇报或“能编译”。 |
| [fix-root-causes](/principles/fix-root-causes) | 验证 | 把每个症状追溯到系统最早出错的地方，在那里修。只有当守卫处理的状态本身合法时，守卫才算修复。 |
| [sequence-verifiable-units](/principles/sequence-verifiable-units) | 验证 | 用于多步骤的工作（批量清扫、迁移、一连串相似的修改），以及怎么叠 commit 和 PR。把工作拆成小单元，每个以一个可验证的状态结束；检查完一个再做下一个；安排交付顺序，让这个顺序本身就能向审查者自证。 |
| [test-behavior-not-implementation](/principles/test-behavior-not-implementation) | 验证 | 写、改或保留一个测试时用。断言代码的使用者能观察到的东西，这样行为坏了测试会失败，只改内部实现时测试照样通过。 |
| [explain-the-number](/principles/explain-the-number) | 验证 | 在你相信、汇报或依据一个测出来的数字行动之前用：加速、回退、吞吐、延迟或评测结果。找出是什么在限制它，并排除它测的其实是别的东西、而不是你以为的那件事。 |
| [guard-the-context-window](/principles/guard-the-context-window) | 下派 | 把大块内容交给子代理；主线程里留摘要，不留原始数据。 |
| [never-block-on-the-human](/principles/never-block-on-the-human) | 下派 | 直接做，把结果给出来，让人事后纠正；只对不可撤回的动作保留确认。 |
| [encode-lessons-in-structure](/principles/encode-lessons-in-structure) | 元 | 把规则编码成 lint、元数据标记、运行时检查或脚本，而不是再加一段文字。 |

</details>

## 这里没带的东西

有几样东西 `poteto-mode` 引用了，但没有打包进来：

- `/deslop` 和 `deslop` skill 在 `cursor-team-kit` 插件里。
- `control-cli`（用于 CLI 和 TUI）和 `control-ui`（用于浏览器、Electron、Web）也在 `cursor-team-kit` 里。
- `/create-skill` 是 Cursor 内置的。Cursor 还内置了一个监视 PR 的 `/autopilot`。在 `poteto-mode` 里，PR 状态相关的请求改走 [babysit 剧本](/playbooks/babysit)。

想要全套，就把 `cursor-team-kit` 和 pstack 一起装上。

## 为什么没有计划类 skill？

Cursor 已经有一个很好的计划模式，和 pstack 配合得很好。不过就我个人而言，我不相信计划。最好的规格就是代码。如果你确实想做计划，[`/poteto-mode`](/entry/poteto-mode) 能覆盖，但这不是默认做法。

## 做成你自己的

`poteto-mode` 是我的风格。你未必想要一模一样的。

输入 [`/automate-me`](/skills/automate-me)。它会挖掘你最近的对话记录，根据你实际的工作方式起草一个 `<your-name>-mode` skill，底层仍然路由到 pstack。你保留 pstack 作为底座，最后在 `poteto-mode` 旁边多出一个你自己的路由 skill。

模型也可以配置。输入 [`/setup-pstack`](/skills/setup-pstack)。它会检测你能用的模型，写一条小的、始终生效的规则，把每个角色（写代码、做判断、各个评审小组）映射到一个模型。每个 skill 都会读这条规则，规则不存在时退回到合理的默认值，所以你只需要覆盖你想改的部分。

默认值变了之后，在变化之前写的规则仍然会钉住旧的默认值，直到你再跑一次 `/setup-pstack`。那次运行会替换它能认出来的旧默认值，并保留模型和默认值不同的其他角色。要去掉一个它认不出来的钉住值，先删掉那个角色的那一行，或者删掉整个文件。

## 自动化

pstack 还附带了一个休眠状态的 [benny 自动化包](/benny/)。benny 会分诊 Slack 里的问题报告，然后复现并修复确认过的 bug，附上真实的 UI 证据。它的文件没有注册成斜杠 skill。

要设置它，把 Cursor 指向 [`FOR_AGENTS.md`](https://github.com/cursor/plugins/blob/main/pstack/automations/benny/FOR_AGENTS.md)。设置过程会把这个包复制到目标仓库的 `.cursor/automations/benny/`，在那里为共享 skill 启用 pstack，并把用户配置放在复制过去的包之外。benny 跑在 Cursor Automations 上，所以只能在 Cursor 里用。

## 许可证

MIT

## 英文原文

::: details 展开英文原文（README.md）
<<< @/upstream/README.md{md}
:::
