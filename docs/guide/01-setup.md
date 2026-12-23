---
title: 安装 pstack
---

# 安装 pstack <Badge type="info" text="01-setup.md" />

> 指南第 1 页。一条命令装插件，跑一次 `/setup-pstack` 选模型，顺手生成验证 skill，然后跑第一个任务。

## 导读

这一页做三件事：装插件，配模型，跑第一个任务。真正值得花心思的是中间那步。

**模型配置的思路。** pstack 不是只用一个模型，它把工作分成几种角色：写代码的子代理、做判断和写文字的子代理、评审小组（几个不同厂商的模型各占一个评审席位）、swarm 的 worker。[`/setup-pstack`](/skills/setup-pstack) 把每个角色用哪个模型写进一条规则文件 `~/.cursor/rules/pstack-models.mdc`，所有 pstack skill 都读它。你只需要改自己在意的角色，没写的角色用默认值。想省钱，就选更小的推理预算，或者把角色设成 `auto`，让它跟主对话用同一个模型。

**验证 skill 是这一页最重要的建议。** 安装快结束时，它会提议为你的项目生成一个 `verify-<app>` skill，教 Agent 像用户一样操作你的应用。原文说得很直接：整份指南里，这个 skill 回报最高。原因在 [证明它能用](/principles/prove-it-works) 那条原则里：能自己检查结果的 Agent，会一直干到检查通过；不能检查的，只能把每个结果都交回给你。

**第一个任务的写法。** 示例提示词 `add a --json flag to this command. text output stays byte-identical. verify both.` 有三个部分：要做什么（加 `--json`），不能破坏什么（文本输出逐字节不变），要怎么证明（两种输出都验证）。这就是后面几页反复讲的“目标加检查办法”。

**Claude Code 用户注意**：命令都要加 `pstack:` 前缀，规则文件也换了位置，细节见 [Claude Code 适配说明](/entry/harness-claude-code)。

## 中文译文

这一页里，你会装好插件，选好 pstack 用的模型，跑第一个任务。安装就是一条命令加一段简短的对话。

### 安装插件 {#install-the-plugin}

在 Cursor 的对话里运行：

```text
/add-plugin pstack
```

Cursor 会确认插件已经装好。

在 Claude Code 里，先运行 `/plugin marketplace add cursor/plugins`，再运行 `/plugin install pstack@cursor-plugins`。Claude Code 会给插件命令加前缀，所以本指南里的每条命令在那里都要带上 `pstack:` 前缀，比如 `/pstack:setup-pstack`，它会把模型规则写到 `~/.claude/rules/pstack-models.md`。其他差异见 [Claude Code 适配说明](/entry/harness-claude-code)。

### 选模型 {#pick-your-models}

运行：

```text
/setup-pstack
```

[`/setup-pstack`](/skills/setup-pstack) 会检测你能用哪些模型，问你的推理预算，把每个角色（写代码的子代理、判断、评审小组）列给你看，再问你想怎么配。回答这些问题就行。它会写出 `~/.cursor/rules/pstack-models.mdc`，这是一条很小的规则，每个 pstack skill 都会读它。

默认配置和 `large` 预算相同。代码、文字和判断类工作跑在 Opus 5.5 上，推理档位是 `xhigh`；评审小组和 swarm worker 跑在 `high`。没有哪个角色高于 `xhigh`。在评审小组之外，Fable 5.2 只在两种情况下运行：你为某个任务点名要它，或者同一份任务说明在 Opus 5.5 上跑了两次都没通过检查。`medium` 把每个角色降一档，`small` 降两档，两者都更省 token。

你只需要覆盖自己在意的部分。规则里没有某个角色的那一行，这个角色就用 skill 的默认值。想恢复默认，就删掉那个角色的那一行。重跑 `/setup-pstack` 时，模型和默认值不同的角色会保留下来。默认值变了以后，变之前写的规则仍然钉着旧的默认值，直到你再跑一次 `/setup-pstack`。那次运行会替换它认得出的旧默认值，告诉你换了哪些，并保留你的其他选择。它认不出的固定值，要去掉的话，先删掉那个角色的那一行，或者删掉整个文件。

你可能会想：用 Auto 会怎样？把某个角色设成 `inherit-parent` 或 `auto`，pstack 就会省略子代理的 `model` 字段，子代理于是继承你父对话的模型。这两个值意思一样，都不是模型标识。评审小组角色的值是一个列表，每一项跑一个子代理，所以列表的长度决定小组的人数。安装时也会配置 `swarm workers`，它是每个 `/swarm` worker 的默认模型，除非某次竞速为每条参赛分支（arm）各指定了模型。

### 验证相关的提议，接不接都行 {#accept-the-verification-offers-or-dont}

安装快结束时，`/setup-pstack` 会在你的项目里找一个能证明应用行为的办法：要么是一个 `verify-*` skill，要么是一套现成的测试脚手架（harness）。两样都找不到时，它会提议一次，用 [`/create-verification-skill`](/skills/create-verification-skill) 生成一个。

答应的话，它会写出 `.cursor/skills/verify-<app>/`。这是一个项目本地的 skill，教 Agent 像用户那样操作你的应用。交给你之前，它会先实际跑通一次，证明这个 skill 能用。拒绝的话，安装继续往下走。你随时可以自己运行 `/create-verification-skill`。[验证并上线](/guide/06-verify-and-ship#create-a-project-verification-skill)一页会详细讲它。

如果你刚接触 pstack，就答应。能检查自己工作的 Agent，会一直干到检查通过。不能检查的 Agent，会把每个结果都交回给你，让你手工检查。整份指南里，验证 skill 的回报最高。

接着，安装会提议一次，用 [`/create-formal-verification-skill`](/skills/create-formal-verification-skill) 生成一个形式化验证 skill，除非项目里已经有了。测试检查的，是有人想到要写的那些情况。形式化验证 skill 检查的是代码的一个关键性质，比如“同一个任务永远不会同时运行两份”，而且在声明的范围内覆盖每一种情况。代码里有并发、重试、状态机或解析器时，答应它：这些地方的 bug 代价高，测试又很少碰到真正出错的那个情况。否则就拒绝，以后情况变了再运行它。[验证并上线](/guide/06-verify-and-ship#prove-a-property-with-a-formal-verification-skill)一页会讲。

安装完成后，开一个新对话。模型规则对新会话生效。

### 控制成本 {#keep-the-cost-in-check}

pstack 会在子代理和评审小组上多花 token。这是严谨的代价。想少花一些：

- 重跑 `/setup-pstack`，选更小的推理预算或更便宜的模型。主对话用强模型，写代码的角色用更便宜、更快的模型，是个不错的分法。
- 把某个角色设成 `auto` 或 `inherit-parent`，让它跑在对话本身的模型上。
- 缩短评审小组的列表。每一项都会跑一个子代理。
- 把 `/poteto-mode` 留给需要严谨的工作。小而明显的改动用不着它。

### 跑第一个任务 {#run-your-first-task}

挑一件真实但小的事，像给同事描述那样描述它：

```text
/poteto-mode add a --json flag to this command. text output stays byte-identical. verify both.
```

盯着 todo 列表。最前面几项是匹配到的剧本的步骤抄进来的。对这个提示词来说，是 Feature 剧本。

接下来你可以正常追问。想让 `/poteto-mode` 在整个对话里一直开着，就在 `/` 菜单里选中它时按 Option+Enter（Mac）或 Alt+Enter（Windows），不要按 Enter。这样它就成了一个 [Custom Mode](https://cursor.com/docs/skills#using-a-skill-as-a-custom-mode)，每一轮都留在上下文里，直到你退出。Custom Mode 在 Agents Window 和 CLI 里可用。直接按 Enter，只会把 skill 附到这一条消息上，随着对话往下走，它的作用会慢慢淡掉。

下一页：[把工作交给 `/poteto-mode` 分派](/guide/02-poteto-mode)。

## 英文原文

::: details 展开英文原文（docs/guide/01-setup.md）
<<< @/upstream/docs/guide/01-setup.md{md}
:::
