---
title: pstack 求助台
---

# pstack 求助台 <Badge type="info" text="poteto-help" />

> pstack 的问路台。新手不知道怎么装、怎么开始，或者不知道该用哪个 skill、剧本、原则时，输入 `/poteto-help` 加上你的问题。它回答问题、给你一条可以直接发的提示词，但不替你开工。

## 导读

### 它解决什么问题

pstack 有四十多个 skill、二十多个剧本、二十多条原则。新用户面对的问题很具体：“我想让它审一下这个分支，该用哪个？”“为什么 `/poteto-mode` 聊着聊着就不生效了？”“怎么省点 token？”。翻 README 找答案很慢，直接问一个普通的 Agent，它又不了解 pstack，容易编。

这个 skill 是一张“问题 → 文件”的路由表。它把常见问题映射到真正持有答案的 skill 或指南页，要求 Agent 先读那个文件再回答，以文件为准。

还有一个更隐蔽的问题：用户问“怎么用 X 做 Y”，一个热心的 Agent 会直接开始做 Y。pstack 的一次运行要开子代理、跑评审团，花的是真金白银。所以这个 skill 的第一条规则就是：**帮助类问题只给答案和提示词，不开工**，让用户自己决定发不发。

### 在 pstack 里的位置

- 它是用户的入口之一，和 [README](/entry/readme)、[官方指南](/guide/)并列。README 和指南首页都写着“卡住了，或者不知道哪个 skill 合适，就问 `/poteto-help`”。
- `disable-model-invocation: true`：只有用户输入 `/poteto-help` 才会运行，Agent 不会自己加载它。
- 它不调用其他 skill 干活，只是读它们、引用它们。唯一的例外：如果用户的消息其实是要干活（比如“用 pstack 修这个 bug”），它会转去读 [`poteto-mode`](/entry/poteto-mode)，在那个模式下把活干了。
- 它会检查几项环境状态，只在影响答案时才提：有没有 `~/.cursor/rules/pstack-models.mdc`（是否跑过 [`/setup-pstack`](/skills/setup-pstack)），项目里有没有 `verify-*` skill（是否需要 [`/create-verification-skill`](/skills/create-verification-skill)），有没有形式化验证 skill（是否需要 [`/create-formal-verification-skill`](/skills/create-formal-verification-skill) 或 [`/maintain-formal-verification-skill`](/skills/maintain-formal-verification-skill)）。

### 运作流程

1. **判断是不是帮助类问题。** 是要干活的，转去 `poteto-mode` 干活，并提一句“用 Custom Mode 可以让它一直生效”。
2. **弄清需求。** 能从消息推断出来就直接去对应小节；推断不出，就问一个五选一的问题（装好环境 / 用 `/poteto-mode` 开始任务 / 挑 skill / 修一次跑歪的运行 / 定制 pstack）。
3. **检查会改变答案的环境状态。** 模型规则缺失而又要紧时，每次对话最多问一次“要不要现在配置模型”。
4. **读目标文件，回答。** 先读路由到的文件，以它为准；给用户的链接用 GitHub 上的公开地址。
5. **回复。** 先给答案，最多一条示例提示词（尽量从 `references/recipes.md` 改编），再附链接。

两个 reference 文件分工：`prompting.md` 讲怎么写一条好的 pstack 提示词（写什么、不写什么），`recipes.md` 是一批可以直接抄的提示词，按场景分组。

### 一个例子

用户刚装好 pstack，在聊天里输入：

```text
/poteto-help which skill should i use to review this branch?
```

Agent 判断这是“挑 skill”类问题，不需要再问选择题。它检查到用户没有 `~/.cursor/rules/pstack-models.mdc`，但问题和模型选择关系不大，所以不提。它读了 `interrogate` 和 `blast-radius` 的 SKILL.md，然后回复：

> 用 `/interrogate`。它让不同的模型分别审这个 diff，各自试着把它弄坏。如果你担心的是 diff 之外的东西被改坏，比如别的模块调用了你改的函数，用 `/blast-radius`。
>
> ```text
> /interrogate the whole branch, but skeptically. don't change anything yet. no nitpicks unless it's a real bug or regression.
> ```
>
> 来源：https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-help/references/recipes.md

它没有开始审查。用户看完，自己决定发不发这条提示词。

### 值得学的地方

- **路由表不持有细节。** 原文明说：“这个文件只负责把问题映射到文件，细节归那些文件所有。转述之前先读，两者不一致时以那个文件为准。”路由表难免会过时，这条规则让过时的路由表最多把人指错地方，不会给出错误的细节。
- **帮助不等于代劳。** “用户问的是怎么做”，所以给提示词，让用户发。这尊重了用户对成本的控制，也让用户学会自己写提示词。
- **提示词的写法本身就是方法论。** `prompting.md` 里“写目标和完成检查，不写步骤，不写你对原因的猜测”这几条，比任何一个 skill 都更能决定 pstack 跑得好不好。值得单独读一遍。

## 中文译文

| 字段 | 内容 |
|---|---|
| `name` | `poteto-help` |
| `description` | 引导用户完成 pstack 的安装配置、使用 `/poteto-mode`，以及为一个任务挑选 skill、剧本或原则。输入 `/poteto-help` 加上一个问题。 |
| `disable-model-invocation` | `true`（模型不会自动调用，只能由用户输入命令触发） |

# Poteto 求助

回答用户关于 pstack 的问题，给他们一条可以发送的提示词，并附上答案出处的文件链接。如果是帮助类问题，不要开始干活。用户问的是怎么做，而一次 pstack 运行要花真实的 token，所以让他们自己去发那条提示词。

一条要求干活的消息，比如“用 pstack 修这个 bug”，不是帮助类问题。读 [`poteto-mode`](/entry/poteto-mode)，在它的规则下把活干了，并提一次：用 Custom Mode 可以让它一直生效。

这个文件把问题映射到持有答案的 skill 和指南页。细节归那些文件所有。转述之前，先读你路由到的那个文件；它和这张映射表不一致时，以它为准。这里的链接指向已安装的插件，用户未必打得开，所以给用户这个文件的公开副本：`https://github.com/cursor/plugins/blob/main/pstack/` 后面接上它的路径。

## 弄清他们需要什么

从消息和对话里推断需求。一个点明的场景，比如“哪个 skill 审 PR？”，直接去对应的小节。如果需求仍然不清楚，问一个多选题，选项如下，然后只回答他们选的那一节：

- 装好环境
- 用 `/poteto-mode` 开始一个任务
- 为某个场景挑一个 skill
- 修一次跑歪了的运行
- 把 pstack 改成我自己的

检查那些会改变答案的状态，只在它确实改变答案时才提：

- 没有 `~/.cursor/rules/pstack-models.mdc`，说明这个用户还没跑过 `/setup-pstack`，所以每个角色都用默认模型。
- 项目里没有 `verify-*` skill 或其他应用 harness（驱动应用的脚本工具），说明 Agent 没有脚本化的手段去驱动应用。问题关于“怎么证明改动能用”时，提一下 `/create-verification-skill`。
- 项目里没有形式化验证 skill，说明除了测试能碰到的范围，没有任何性质被检查过。问题关于竞态、不变式，或者别的测试很少碰到的情况时，提一下 `/create-formal-verification-skill`。如果已经有一个，而它覆盖的代码在它记录的“最后一次同步”提交之后改过，并且问题涉及那段代码，提一下 `/maintain-formal-verification-skill`。

模型规则缺失、而这一点又要紧时，问用户要不要现在给每个角色挑模型、定一个推理预算。要紧的情况是：用户是新手，问题关于安装配置或成本，或者答案取决于跑的是哪些模型。每次对话最多问一次。如果需求也不清楚，两个问题一起问。给两个选项：

- 现在：给他们 `/setup-pstack` 让他们输入，同时也回答他们的问题。
- 以后：回答他们的问题，再加一行，说明在他们跑 `/setup-pstack` 之前，每个角色都保持默认模型。

## 装好环境

1. 在聊天里用 `/add-plugin pstack` 安装，或者从侧边栏的 Customize 里安装。
2. 运行 [`/setup-pstack`](/skills/setup-pstack)。它会问一个推理预算，给每个角色对应一个模型，并写一条规则。这条规则对新开的对话生效。然后它会分别提议一次，为项目生成一个验证 skill 和一个形式化验证 skill，除非项目里已经有了。
3. 用 `/poteto-mode` 开始一个真实的任务，带上一个目标，以及一个能判定通过或失败的检查。

安装本身什么都不改变，直到用户调用某个 skill。只有 `/setup-pstack` 会因为用户说的话而加载。[README](/entry/readme) 和[指南第 1 页](/guide/01-setup)有细节。提出和他们一起斟酌第一条提示词的措辞，按 [`references/prompting.md`](#reference-prompting) 来。

如果担心成本，说清楚 token 花在哪里、怎么少花。pstack 额外的 token 花在子代理和评审团上。重跑 `/setup-pstack`，选一个更小的预算或更便宜的模型。设为 `auto` 或 `inherit-parent` 的角色跑在对话本身的模型上，如果对话跑的是 Auto 或更便宜的模型，就能省 token。评审团列表短一些，就少跑一些子代理，列表里每一项对应一个。把 `/poteto-mode` 留给需要严谨的工作。

pstack 是为 Cursor 做的，它也能装进 Claude Code：先 `/plugin marketplace add cursor/plugins`，再 `/plugin install pstack@cursor-plugins`。在那里，每个命令都要加 `pstack:` 前缀，比如 `/pstack:poteto-mode`。[Claude Code 适配说明](/entry/harness-claude-code)把 Cursor 里的名字对应过去，需要 Cursor 独有功能（比如 Bugbot 或 Automations）的步骤会被跳过，并留一行说明。

其他工具也能读这些 skill，因为它们用的是 Agent Skills 格式。但大多数工作流 skill，包括 `/poteto-mode`、`/how` 和 `/teach`，会启动 Cursor 子代理，有些还按角色指定模型；而 Custom Modes 和 `/loop` 是 Cursor 的功能，所以这些部分在别的工具里可能用不了。

## 用 `/poteto-mode` 开始一个任务

`/poteto-mode` 把任务匹配到一个剧本，把剧本的步骤复制进 todo 列表，并在步骤需要时运行其他 skill。一条好的提示词说清目标，以及怎么判断做完了。它不列 skill，因为手写的顺序容易漏掉或打乱剧本本来会保留的步骤。帮用户斟酌措辞之前，先读 [`references/prompting.md`](#reference-prompting)。[指南第 2 页](/guide/02-poteto-mode)有例子。

`/poteto-mode` 是否一直生效，取决于用户怎么启动它：

- 在 `/poteto-mode` 上按 Enter，会把这个 skill 附到一条消息上。随着对话推进，它会逐渐淡出。
- 在 Mac 上按 Option+Enter、在 Windows 上按 Alt+Enter，或者在 skill 条目里选 Use as Mode，会把它变成一个 Custom Mode。它每一轮都留在上下文里，直到用户退出这个模式，并且不会出现在闲聊的轮次里。
- Cursor 的文档列出 Custom Modes 可以在 Agents Window 和 CLI 里用。在别的地方，每开始一个新任务都用 `/poteto-mode` 开头。

聊到这个话题时，附上 [Cursor 的 skills 文档](https://cursor.com/docs/skills)。对话进行到一半时，说“new task”会让这个模式重新匹配一个剧本。`/poteto-mode` 在它的剧本步骤启动子代理时，已经在用 `poteto-agent`。要让你自己启动的子代理也是这个风格，用 `subagent_type: "poteto-agent"` 启动它。

## 挑一个 skill

默认答案是 `/poteto-mode`，它会在步骤需要时运行其余大部分 skill。当用户想要的某样东西比剧本给的多或少时，直接点名一个 skill。推荐之前先读那个 skill，并给一条示例提示词。

| 用户想要 | Skill |
|---|---|
| 严谨地完成任何不简单的任务 | [`/poteto-mode`](/entry/poteto-mode) |
| 在 Agent 开工之前，确认它理解了自己的目标和问题 | [`/in-your-own-words`](/skills/in-your-own-words) |
| 在发出去之前，把一条提示词改写得更深而不是更长：一位顶尖专业人士会补充什么、他们的原始材料和方法、一个外部检查。它只返回提示词，不做任务 | [`/sharpen`](/skills/sharpen) |
| 学会自己在做的东西的行话，包括从相邻领域借来的词，每个引用的来源都核实过，并用这些词重写他们的描述 | [`/reframe`](/skills/reframe) |
| 知道代码现在是怎么工作的，或者新代码该放在哪 | [`/how`](/skills/how) |
| 知道代码为什么是这个形状，或者某个数字是从哪来的 | [`/why`](/skills/why) |
| 理解一次改动或一个子系统，用平白的话讲 | [`/teach`](/skills/teach) |
| 回顾自己最近在某个主题上的工作 | [`/recall`](/skills/recall) |
| 补上这个对话里自他们上一条消息以来发生的事，用平白的话和小图示，列出每一件等他们拍板的事，并且光看回复就能做决定 | [`/ketchup`](/skills/ketchup) |
| 像 `/ketchup` 那样补课，但做成一段带字幕的幻灯片短视频，等他们拍板的事以文字附在下面 | [`/ketchup-video`](/skills/ketchup-video) |
| 知道一个小 diff 可能弄坏它自身之外的什么 | [`/blast-radius`](/skills/blast-radius) |
| 在写跨函数边界的代码之前，定下类型和模块形状 | [`/architect`](/skills/architect) |
| 对同一份任务说明做几次尝试，合并成最好的一个 | [`/arena`](/skills/arena) |
| 以云端 Agent 的形式，按切片并行跑检查，或者让几个 worker 赛跑 | [`/swarm`](/skills/swarm) |
| 让不同的模型审一个 diff，并试着把它弄坏 | [`/interrogate`](/skills/interrogate) |
| 有便宜的本地测试时，先写测试再修 bug | [`/tdd`](/skills/tdd) |
| 对 `.ts` 或 `.tsx` 的工作套用 TypeScript 规则 | [`/typescript-best-practices`](/skills/typescript-best-practices) |
| 审查之前删掉注释，用一个没写这些注释的审查者 | [`/no-comments`](/skills/no-comments) |
| 把文字里的 AI 痕迹清掉 | [`/unslop`](/skills/unslop) |
| 按标准写文档、RFC、README、PR 描述或提交信息 | [`/technical-writing`](/skills/technical-writing) |
| 用平白的话把上一条回复再听一遍 | [`/bro`](/skills/bro) |
| 给 Agent 一种脚本化的手段去驱动应用、证明行为 | [`/create-verification-skill`](/skills/create-verification-skill) |
| 让一个验证 skill 和它的功能地图重新和应用对齐 | [`/maintain-verification-skill`](/skills/maintain-verification-skill) |
| 形式化验证一个竞态、不变式，或者别的测试很少碰到的性质 | [`/create-formal-verification-skill`](/skills/create-formal-verification-skill) |
| 在它覆盖的代码改了之后，把一个形式化验证重新对齐，并弄清一个失败是跑偏还是 bug | [`/maintain-formal-verification-skill`](/skills/maintain-formal-verification-skill) |
| 把一个 TLA+ 模型或一个 Lean 4 证明画成 Mermaid 图，并给出到每一处规则违反或未证明缺口的最短路径 | [`/statechart`](/skills/statechart) |
| 在报告或依据一个性能数字行动之前，先核查它 | [`/benchmark-checklist`](/skills/benchmark-checklist) |
| 跑一个大的或跨领域的改动，或者一个离开一阵后回来再审的改动 | [`/figure-it-out`](/skills/figure-it-out) |
| 运行期间记决策日志，事后回顾 | [`/show-me-your-work`](/skills/show-me-your-work) |
| 给每个角色挑一个模型，定一个推理预算 | [`/setup-pstack`](/skills/setup-pstack) |
| 把自己的工作习惯变成一个个人模式 skill | [`/automate-me`](/skills/automate-me) |
| 把一个完成的任务教会的东西变成对 skill 的修改 | [`/reflect`](/skills/reflect) |
| 让 Agent 在这个仓库里别再重复同样的错误 | [`/correct`](/skills/correct) |
| 审查面向 Agent 的文字，把能强制执行的规则换成代码和检查，其余的用盲测消融（blinded ablation）来删减 | [`/no-prose`](/skills/no-prose) |
| 做一个页面，页面上的按钮通过 webhook 唤醒一个 Grok Bot | [`/make-bot-ui`](/skills/make-bot-ui) |
| 在 pstack 里找路 | `/poteto-help` |

如果这个目录旁边有某个 skill 目录不在表里，读它的 frontmatter，按它的 description 来路由。`principle-*` 目录在下面讲原则的部分覆盖。

容易混的几组：

- `/how` 解释代码做了什么。`/why` 解释原因。`/teach` 跑其中一个或两个，再用平白的话讲结果。
- `/arena` 给每个 worker 同一份任务说明，再合并各自最好的部分。`/swarm` 把工作分成切片或一场赛跑，返回一份报告。
- `/interrogate` 审 diff 本身。`/blast-radius` 找 diff 之外的破坏，并证明让这次改动安全的那一个事实。
- `/recall` 跨最近的几次对话重建上下文。`/ketchup` 只覆盖这个对话里自用户上一条消息以来的内容。接着某一个特定的对话或分支干，是 Session pickup 剧本。
- `/figure-it-out` 设计一次严谨的运行。Autonomous run 剧本把一个任务推到一个完成条件。
- `/correct` 从反复出现的 Agent 错误出发，把修正固化下来。`/no-prose` 自上而下审查现有的文档、规则和 skill，删掉通不过盲测消融的文字。

不在 pstack 里的：

- `/deslop`、`control-cli` 和 `control-ui` 在 `cursor-team-kit` 插件里。
- `/loop` 和 `/create-skill` 是 Cursor 内置的。
- pstack 没有 `/orchestrate` skill。如果斜杠菜单里出现了 `/orchestrate`，那是别的插件提供的。

## 剧本和原则

剧本是 `/poteto-mode` 里面的步骤列表，不是 skill，所以没有斜杠命令。在 `/poteto-mode` 里，描述任务就会选中一个剧本，下面这些说法会直接点名一个：

- “babysit this pr”或“check on pr 123”运行 Babysit（盯 PR）。它把 PR 推到可以合并的状态，然后停下。除非用户要求合并、合入或上线（merge、land、ship），否则它不合并。
- “land the stack”运行 Shipping。
- “take over this branch”运行 Session pickup。
- “pause safely”运行 Pause safely。
- “full autopilot on this queue”运行 Autopilot-full。“autopilot, don't merge”运行 Autopilot-stack。
- “run the eval playbook”运行 Eval。

不用 `/poteto-mode` 的话，像“babysit this pr”这样的说法可能会启动 Cursor 自己做同一件事的 skill。[`poteto-mode`](/entry/poteto-mode) 的 Playbooks 一节列出了所有剧本。[指南第 6 页](/guide/06-verify-and-ship)讲开 PR、盯 PR 和合入 PR。

pstack 没有做计划的 skill。Cursor 的 Plan Mode 可以和它一起用。对于跨多个阶段或多个叠起来的 PR 的工作，让 `/poteto-mode` 出计划会运行 [Multi-phase plan 剧本](/playbooks/multi-phase-plan)，它只写计划，不实现。设计问题，用 Prototype 剧本或 `/architect` 先在代码里定下来。

原则是只讲一条规则的 skill，`/poteto-mode` 会读它们，并在回复里引用。用户很少直接调用。他们用名字来引导，比如“apply prove it works. show me the real output.”。输入 `/principle-<name>` 仍然可以按需加载一条。[指南第 8 页](/guide/08-principles)把它们都列了出来。

## 修一次跑歪了的运行

| 症状 | 修法 |
|---|---|
| 模式几轮之后就不起作用了 | 它是用 Enter 启动的。用 Custom Mode 启动，或者每个任务都以 `/poteto-mode` 开头。 |
| 一个问题被当成了上一个任务的下一步 | 说“new task”，或者说这一轮不需要这个模式。 |
| 新选的模型没有生效 | `/setup-pstack` 写的规则对新对话生效。开一个新对话。 |
| 运行花得比预期多 | 见“装好环境”下面讲成本的那一段。 |
| 某个 skill 没有自己加载 | 只有 `/setup-pstack` 会因为用户说的话而加载。其他的在用户输入它们、或者 `/poteto-mode` 运行它们时加载，而 `/poteto-mode` 并不会运行每一个 skill。 |
| 并行的 Agent 互相覆盖了对方的改动 | 给每个 Agent 一个自己的 worktree，或者把它们作为云端 Agent 运行，每个都有自己的机器。 |
| 一次通宵运行动了，但什么都没做完 | `/loop` 需要一个能判定通过或失败的检查，而不是一个时长。见[指南第 7 页](/guide/07-overnight)。 |
| 回复因为构建是绿的就宣称成功 | 要求看真实的命令、流程、存储的值或性能剖析。这就是“证明它能用”原则。 |

对于跑偏的运行，[`references/prompting.md`](#reference-prompting) 里有一句话就能拉回来的引导。[指南第 10 页](/guide/10-recipes-and-pitfalls)有更多坑和值得抄的提示词。

## 把 pstack 改成我自己的

- [`/automate-me`](/skills/automate-me) 从用户自己的历史里起草一个个人模式 skill，和 `/poteto-mode` 一起用。
- 一次会话之后，[`/reflect`](/skills/reflect) 把它的教训变成用户批准的 skill 修改。
- `/poteto-mode write a skill for <workflow>` 运行编写 skill 的剧本。Eval 剧本对一次 skill 修改做盲测。
- 一个表现不对的 skill，在它自己的 PR 里修，不要在它出问题的那次功能开发里顺手修。

[指南第 9 页](/guide/09-make-it-yours)讲了上面每一项。

## 回复

先给答案。最多给一条示例提示词，放在代码块里，有合适的就从 [`references/recipes.md`](#reference-recipes) 改编，然后附上那个文件的链接。保持简短，除非用户要的是整张地图。

## 英文原文

::: details 展开英文原文（skills/poteto-help/SKILL.md）
<<< @/upstream/skills/poteto-help/SKILL.md{md}
:::

## reference：prompting.md {#reference-prompting}

### 中文译文

# 斟酌提示词

一条提示词说清意图和完成的检查。步骤由剧本提供，所以几句平白的话胜过一份规格说明。

## 要写进去的

- 目标。说清什么出了问题，或者用户想要什么。
- 完成的检查。它能判定通过或失败。“让它更好”和一个时长都不是检查。
- 要展示的证明。要求看真实的命令输出、一段流程的视频、存储的值，或者前后对比的数字。
- 用户已经知道的。一个症状、一个复现步骤、一段日志或一个链接，都能省掉 Agent 一次搜索。
- 真实的约束。“repro first”（先复现）、“don't change any code yet”（先别改代码）、“zero behavior change”（行为零变化）和“let me review before proceeding”（继续之前让我审一下），每一条都会改变 Agent 的做法。

## 不要写进去的

- 怎么做。说要达成什么，给 Agent 留出找到更好办法的空间。
- 一串 skill 或步骤。手写的顺序会漏掉或打乱剧本本来会保留的步骤。只在要推翻某一个选择时才点名一个 skill。
- 用户对原因的猜测，在 Agent 复述问题之前都别说。一个说出口的猜测会缩窄搜索范围。

## 先把上下文装进来

- 对于一份很乱的报告，让 Agent 在做任何事之前，先用自己的话、用平白的英文复述底层的问题。误读会在任何代码出现之前暴露出来。
- 在新对话里，先 `/recall` 这个主题上之前的工作。旧对话里有新 Agent 缺的上下文。
- 改陌生代码之前，让 `/how` 讲机制，让 `/why` 讲原因。一个没有理清模型的 Agent，会在第一个看起来说得通的地方修症状。
- 让 `/teach` 为一个选择立论，比如“说服我它修的是原因而不是症状”。一个论证比一份总结更容易检查。

## 先设计，再出计划

- 永远不要接受第一个设计。要几个方案的原型，UI 的话附截图或视频，凭证据挑。
- 让原型回答悬而未决的问题。不要对一份抽象的计划做对抗式审查，因为审查者会编造出永远不会发生的风险。
- 对于共享的包或 API，先要 README 或教程，再倒推回代码。文档会成为 Agent 自我检查的靶子。
- 设计定下来之后才要计划。计划的每一步都以一个检查结尾。

## 追问要短

- 一旦对话里已经有了任务，“do it”“continue”和“keep going until done”本身就是完整的提示词。
- 话题变了，就以“new task”开头。否则这个模式会把消息当成下一步。

## 离开之前

- 说“im going to bed”或“im stepping away”，这样 Agent 就不再问你。
- 把“完成”写成每一轮迭代都能跑的检查，把这个判定条件交给 `/loop`。
- 要求从一个指定的基础分支拉一个新的 worktree。
- 提前回答 Agent 会停下来问的事，比如“don't ask me before committing”（提交前不用问我）。
- 要一份决策日志，事后审查。
- 给一个出口：“if you're truly stuck after a few hours, stop and write up why”（如果几个小时后真的卡住了，停下来写清楚原因）。

## 一句话引导

- 重申目标：“i said the goal is to repro. i did not ask for a fix yet.”（我说了目标是复现，我还没让你修。）
- 点名原则：“apply prove it works. show me the real output, not the build log.”（用“证明它能用”原则。给我看真实输出，不是构建日志。）
- 点原则的名字之所以管用，是因为 Agent 已经读过那条规则。它的回复会说出这条规则改变了哪个决定。

### 英文原文

::: details 展开英文原文（skills/poteto-help/references/prompting.md）
<<< @/upstream/skills/poteto-help/references/prompting.md{md}
:::

## reference：recipes.md {#reference-recipes}

提示词本身保持英文原样，因为它们是可以直接复制发送的命令；每条后面的说明文字做了翻译。

### 中文译文

# 值得抄的提示词

换成真实的路径、skill 和完成检查。口语化的措辞也行。

## 理解

- `/poteto-mode read <thread>. restate the underlying issue in your own words, in plain english.`
- `/in-your-own-words <long or messy ask>`
- `/sharpen <the prompt you're about to send>`
- `/reframe <what you're building, in your own words>`
- `/poteto-mode investigate why <symptom>. give me what we know, what data you used, and your best hypotheses. don't change any code yet.`
- `use /how to understand <subsystem>. then use /why to find out why it broke recently.`
- `/recall my work on <topic> from last week, then read <issue>.`
- `/teach me why you implemented it this way and not <other way>. what did you trade off?`
- `/poteto-mode take over this branch. read the decision log, find what's done, and continue. don't redo finished work.`

## 构建

- Bug：`/poteto-mode <symptom>. repro first, then fix and verify.`
- 应用里的 bug：`/poteto-mode repro this with /verify-<app>. if it repros on main, fix it and show me a video as proof.`
- 有便宜测试的 bug：`/poteto-mode repro <bug> first. if there's a cheap test path, /tdd it. then fix and rerun.`
- 功能：`/poteto-mode add <behavior>. <current output> stays byte-identical. verify both.`
- 重构：`/poteto-mode move <code> into one module, zero behavior change. record the current output first and prove it's unchanged after.`
- 性能：`/poteto-mode <operation> takes <time> on <fixture>. trace it, fix the measured cause, show me before and after.`

## 设计和计划

- `/poteto-mode prototype a few options for <feature>. take screenshots or videos for me to compare.`
- `/poteto-mode we need <feature>. /architect it first, and answer open questions with prototypes. let me review before proceeding.`
- `/poteto-mode write a tutorial for how i would use <new package> first. then /teach me why it beats the current one.`
- `ask /arena for a second opinion on this thread and our approach.`
- `/poteto-mode turn this design into a plan. small verifiable PRs, each with its own verification steps.`
- `/poteto-mode plan the migration of <library> to <target>. small verifiable PRs. the result must match the original exactly, bugs included.`

## 审查和上线

- `/interrogate the whole branch, but skeptically. don't change anything yet. no nitpicks unless it's a real bug or regression.` 把 Dropped 列表也读一下。
- `/no-prose <dir or repo>` 审查面向 Agent 的 markdown，把能强制执行的规则固化到代码和 lint 里，其余的用盲测消融来删减。
- `/create-formal-verification-skill prove <property> holds in <module>, even when <steps> interleave or retry.` 在那段代码经过合并或重构之后：`/maintain-formal-verification-skill`。
- `/swarm check every package under <dir> against its check script. one worker per package. one report.`
- `/poteto-mode open the pr. small ordered commits, evidence in the description.`
- `/poteto-mode babysit this pr. get it green.` 只看状态的话：`/poteto-mode check on pr <number>. anything outstanding?`
- `/poteto-mode land the stack.`

## 离开和回来

- `/poteto-mode im going to bed. <goal> in a fresh worktree off <base>. done means <checks>. keep a decision log. don't ask me before committing. /loop until done. if you're truly stuck after a few hours, stop and write up why.`
- `/show-me-your-work catch me up on what you did last night.` 先读它的 Attention 一节。
- `/ketchup` 让你补上这个对话里自你上一条消息以来的内容，并列出每一个等你拍板的决定。
- `/poteto-mode full autopilot on this queue. each item is independent.`
- `/poteto-mode autopilot these changes, but don't merge. i'll land them.`
- `/reflect capture what we learned so the next run doesn't repeat it.` 只批准那些会改变未来某个决定的修改。
- `/bro` 用平白的话复述上一条回复。

### 英文原文

::: details 展开英文原文（skills/poteto-help/references/recipes.md）
<<< @/upstream/skills/poteto-help/references/recipes.md{md}
:::
