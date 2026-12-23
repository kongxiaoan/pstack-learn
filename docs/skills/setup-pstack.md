---
title: 配置 pstack 的模型
---

# 配置 pstack 的模型 <Badge type="info" text="setup-pstack" />

> 检测你能用的模型，问你要多大的推理预算，给 pstack 的每个角色定一个模型，写成一条常驻规则 `~/.cursor/rules/pstack-models.mdc`，覆盖各 skill 里的默认值。装完 pstack 第一件事就是跑它。

## 导读

### 它解决什么问题

pstack 里的子代理分很多角色：写代码的、做判断的、擂台上比拼的、交叉裁判、蜂群里干杂活的。每个 skill 都写死了默认模型，默认值偏贵（多数是 Opus 5.5 的 `xhigh`）。问题是：

- 不是每个人都能用到默认模型，传一个不存在的模型标识，`Task` 会直接报错。
- 有人想省钱，有人想全程用 Auto。
- 默认值会随 pstack 升级变化，用户自己的选择不能被覆盖掉。

这个 skill 把所有这些收拢到一个文件里，所有 pstack skill 都读它。

### 在 pstack 里的位置

- 这是 pstack 里唯一一个没有 `disable-model-invocation: true` 的 skill，用户说“配置 pstack 模型”之类的话时模型也能自己加载它。
- [`poteto-mode`](/entry/poteto-mode) 的 Subagents 一节读这个文件，按角色取模型；文件没有 `# defaults: 3` 一行时，提醒用户重跑一次。
- [`arena`](/skills/arena)、[`swarm`](/skills/swarm)、[`interrogate`](/skills/interrogate) 各自读自己的那一行。
- 收尾时它会各问一次要不要用 [`create-verification-skill`](/skills/create-verification-skill) 和 [`create-formal-verification-skill`](/skills/create-formal-verification-skill) 生成验证 skill。
- 在 Claude Code 里，规则写到 `~/.claude/rules/pstack-models.md`，模型写成 `opus xhigh` 这种形式，见 [Claude Code 适配](/entry/harness-claude-code)。官方指南 [安装与配置](/guide/01-setup) 讲了用户视角的流程。

### 配置文件的格式

文件是一个 Cursor rule（`.mdc`），frontmatter 里 `alwaysApply: true`，所以每个新会话都会自动带上。正文是注释行加“每个角色一行”：

```
---
description: pstack per-role model choices (overrides skill defaults)
alwaysApply: true
---
# pstack model configuration. One line per role. Delete a line to fall back to the skill default.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit Task `model` and spawn `generalPurpose`). Alias entries in a panel list still count toward its fan-out.
# defaults: 3
# budget: large (xhigh)
feature, refactoring: claude-opus-5-5-xhigh-fast
...
```

逐行说：

- 第一行注释：每个角色一行；删掉一行，这个角色就回到 skill 的默认值。
- 第二行注释：值写 `inherit-parent` 或 `auto`，表示这个角色跑在父会话的模型上（调用 `Task` 时不传 `model`，并用 `generalPurpose` 类型）。在评审席位列表里，这种别名条目照样算一个席位。
- `# defaults: 3`：格式版本号。没有这一行说明是旧版 setup 写的，里面有些值是旧默认值而不是用户的选择，重跑时会被识别和替换。
- `# budget: large (xhigh)`：用户选的预算档和它对应的推理档位。
- 其余每行是 `角色: 值`。值是一个模型标识，或者逗号分隔的列表。

模型标识的结构是 `<厂商>-<家族>-<版本>-<推理档位>[-fast]`，比如 `claude-opus-5-5-xhigh-fast`。推理档位是最后一个记号，有 `-fast` 时是倒数第二个。阶梯是 `xhigh` > `high` > `medium` > `low`，任何角色都不超过 `xhigh`。Opus 5.5 总是用 `-fast` 版本；Fable 5.2 和 Gemini 没有 fast 版本；Gemini 4 Neon 的档位从 `low` 到 `xhigh`。

### 各个角色

| 角色 | 默认值 | 谁用它 | 值的类型 |
|---|---|---|---|
| `feature, refactoring` | `claude-opus-5-5-xhigh-fast` | [`feature`](/playbooks/feature)、[`refactoring`](/playbooks/refactoring) 剧本里写代码的子代理 | 单个模型 |
| `bug-fix` | `claude-opus-5-5-xhigh-fast` | [`bug-fix`](/playbooks/bug-fix) 剧本 | 单个模型 |
| `perf-issue` | `claude-opus-5-5-xhigh-fast` | [`perf-issue`](/playbooks/perf-issue) 剧本 | 单个模型 |
| `hillclimb` | `claude-opus-5-5-xhigh-fast` | [`hillclimb`](/playbooks/hillclimb) 剧本 | 单个模型 |
| `judgment and prose` | `claude-opus-5-5-xhigh-fast` | 写文字、做判断的子代理 | 单个模型 |
| `arena runners` | Fable、Opus、Gemini 各一 | [`arena`](/skills/arena) 里同题比拼的选手 | 列表，几个条目就跑几个 |
| `arena cross-judge pool` | `claude-opus-5-5-high-fast, gemini-4-neon-xhigh` | arena 的交叉裁判，只跑一个，按顺序挑第一个与父会话不同厂商的 | 按偏好排序的列表 |
| `swarm workers` | `claude-opus-5-5-high-fast` | [`swarm`](/skills/swarm) 的每个 worker；poteto-mode 里的琐碎机械改动和验证也用它 | 单个模型 |
| `interrogate reviewers` | Fable、Opus、Gemini 各一 | [`interrogate`](/skills/interrogate) 的对抗评审 | 列表，几个条目就跑几个 |

注意：Fable 和其他 Claude 模型算同一家厂商，所以交叉裁判池里 Fable 和 Opus 只能在同样的场合当裁判；`inherit-parent` 和 `auto` 永远不当裁判。

### 预算怎么换算

三档预算：`large` 保持默认档位，`medium` 降一档，`small` 降两档，到 `low` 为止。举例：

| 默认值 | large | medium | small |
|---|---|---|---|
| `claude-opus-5-5-xhigh-fast` | 不变 | `claude-opus-5-5-high-fast` | `claude-opus-5-5-medium-fast` |
| `claude-opus-5-5-high-fast` | 不变 | `claude-opus-5-5-medium-fast` | `claude-opus-5-5-low-fast` |
| 评审席位里的 `gemini-4-neon-xhigh` | 不变 | `gemini-4-neon-high` | `gemini-4-neon-medium` |

换算后的标识如果检测不到，就用同家族里不超过目标档位的最高档；还找不到，就标成“需要选择”，让用户挑。

### 运作流程

1. 检测能传给 `Task` 的模型标识；检测不到就请用户贴。没确认可用的真实标识绝不写入。
2. 读现有文件。丢掉已退役的角色行；把认得出的旧默认值换成新默认值（比如评审席位里的 `gemini-4-neon-high` 换成 `gemini-4-neon-xhigh`，旧版的 `# budget: unlimited` 换成 `large`），告诉用户换了哪些。用户自己的选择一律保留。
3. 问预算，套用换算，列出每个角色和它的模型，请用户确认或改。
4. 校验：每个真实标识都在检测集合里，且不超过 `xhigh`。
5. 整个覆盖写入文件，保证重跑结果一致。
6. 告诉用户：新会话生效，重跑本 skill 可以更新。
7. 可选：项目里没有验证 skill 时，问一次要不要生成。
8. 可选：没有形式化验证 skill 时，也问一次。

### 一个例子

一位工程师的账号只开了 Opus 5.5 和 Gemini 4 Neon，没有 Fable，而且想省点钱。

```text
/setup-pstack
```

Agent 枚举出可用的模型标识，发现没有 `claude-fable-*`。问预算时选了 `medium — high reasoning`。换算后：

- 代码和判断类角色：`claude-opus-5-5-high-fast`。
- `swarm workers`：`claude-opus-5-5-medium-fast`。
- `arena runners` 列表里的 `claude-fable-5-2-high` 不在检测集合里，同家族也没有可用标识，标成“需要选择”。

Agent 展示整张表，问怎么处理那个席位，对方选了 `auto`。最终写入的那一行是：

```
arena runners: auto, claude-opus-5-5-high-fast, gemini-4-neon-high
```

席位数仍然是 3，`auto` 那个席位跑在当前聊天的模型上。最后 Agent 发现项目里没有 `verify-*` skill，问了一次要不要生成，对方说先不要，Agent 就不再提。

### 值得学的地方

- **一个文件，删行即恢复默认。** 用户只写自己在意的角色。没有复杂的合并逻辑。
- **区分“旧默认值”和“用户的选择”。** 靠 `# defaults: N` 版本行和明确的识别规则，升级时只替换认得出的旧默认值，其余一律保留，并告诉用户换了什么。这是配置迁移里很少有人做对的一件事。
- **绝不写入没确认过的模型标识。** 写错一个标识，下游每个 skill 都会在 `Task` 调用时失败。校验放在写入之前。

## 中文译文

### frontmatter

| 键 | 原文 | 译文 |
|---|---|---|
| `name` | `setup-pstack` | `setup-pstack` |
| `description` | Configure which models pstack uses per role and at what reasoning budget. Detects your available models and writes an always-applied rule that overrides the skill defaults. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's model choices. | 配置 pstack 每个角色用哪个模型、用多大的推理预算。检测你可用的模型，写一条常驻生效的规则，覆盖各 skill 的默认值。用于 `/setup-pstack`、“configure pstack models”、“pstack budget”，或者修改 pstack 的模型选择。 |

### Setup pstack

写入 `~/.cursor/rules/pstack-models.mdc`。这是一条常驻生效的规则，为 pstack 的每个角色设定模型。

#### 步骤

##### 1. 检测可用模型

列出这个会话里你能传给 `Task` 子代理的模型标识。这是可靠的来源。如果 Cursor 还提供了能列出用户可用模型的 models API 或 CLI，为了完整，优先用它。如果一个都检测不到，请用户把他们能用的模型标识贴过来。绝不写入一个你没确认可用的真实模型标识。别名 `inherit-parent` 和 `auto` 虽然不是检测到的标识，但始终有效。

##### 2. 读取当前状态

默认的角色到模型的映射，就是下面第 5 步给出的规则样式。如果 `~/.cursor/rules/pstack-models.mdc` 已经存在，读它，把它的 `# budget` 行和各角色的值当作当前选择。否则从那些默认值开始。如果某一行的角色不在第 5 步里，比如 `hardest tasks`、`architect runners`、`reflect tooling` 或 `why investigators`，它来自一个已退役的角色。删掉这一行。

更早的默认值曾在评审席位上放过另一个 Gemini 模型，后来是 `gemini-4-neon-high`。所以在任何规则里，评审类角色（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）中的 `gemini-4-neon-high` 条目，或者 `gemini-4-neon-*` 以外的任何 `gemini-4-*` 条目，都是旧默认值。每一个都换成 `gemini-4-neon-xhigh`。其他档位的 Gemini 4 Neon 条目是用户的选择，保留。告诉用户你替换了哪些条目。

没有 `# defaults: 3` 一行的规则来自更早的 setup。那个 setup 为每个角色都写了一行，所以其中有些值是旧默认值，不是选择。进入第 3 步之前，替换这些值：

- 一个 `arena cross-judge pool` 列表，如果恰好由一个 `claude-fable-*` 条目、一个 `claude-opus-*` 条目和一个 `gemini-*` 条目组成（顺序不限），就换成这个角色在第 5 步里的列表。Fable 和 Opus 是同一家厂商，所以 Fable 条目能当裁判的场合，Opus 条目也同样能当。
- `# budget: unlimited` 一行换成 `large`，因为没有角色运行在 `xhigh` 以上。
- 如果规则里也没有 `# defaults: 2` 一行，那么匹配 `grok-*` 的标识就是旧标识。`feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb` 或 `swarm workers` 中的旧标识，换成这个角色在第 5 步的默认值。在评审类角色（`arena runners`、`arena cross-judge pool`、`interrogate reviewers`）中，一个恰好由一个 `claude-opus-*` 条目和一个旧标识组成的列表（顺序不限），换成这个角色在第 5 步的列表。在其他任何列表里，每个旧标识都换成 `claude-opus-5-5-high-fast`。

其他每一个值都是用户的选择，保留，包括其他角色里的旧标识，以及每一个 `inherit-parent` 或 `auto` 值。告诉用户你替换了哪些值。

##### 3. 预算、映射和确认

**(a) 问预算。** 优先用 AskQuestion，不用自由文本。给出这三个选项，标签一字不改；如果规则里记录了当前预算，说出来。没有规则时，说明 `large` 与 skill 默认值一致。

- `large — xhigh reasoning`
- `medium — high reasoning`
- `small — medium reasoning`

**(b) 套用预算。** 从 skill 默认值建立工作表。重跑时，凡是用户在家族、列表或别名（`inherit-parent`、`auto`）上改过的角色，保留。家族按 **arena** skill 的 Phase A 定义，所以 Fable 自成一个家族。每个角色有一个目标档位，即它默认值的档位按预算移动后的结果。`large` 保持不变，`medium` 降一级，`small` 降两级，阶梯是 `xhigh` > `high` > `medium` > `low`。任何角色都不超过 `xhigh`，目标落到阶梯底部就停在那里。多数默认值在 `xhigh`，每个预算标签写的就是这些角色落到的档位。把角色里每一个真实标识（包括评审席位的条目）的档位记号设为这个角色的目标档位。档位记号是最后一个记号，或者在结尾是 `fast` 时，是它前面那个。如果结果不是一个检测到的标识，就用同家族中、档位不高于目标的最高档的已检测标识；还没有，就把这个角色标为需要选择。`inherit-parent` 和 `auto` 不变。所以 `medium` 把 `claude-opus-5-5-xhigh-fast` 变成 `claude-opus-5-5-high-fast`，把 `claude-opus-5-5-high-fast` 变成 `claude-opus-5-5-medium-fast`；`small` 把它们分别变成 `claude-opus-5-5-medium-fast` 和 `claude-opus-5-5-low-fast`。Opus 5.5 总是用它的 `-fast` 标识，所以每个 Opus 5.5 的值都以 `-fast` 结尾。Fable 5.2 和 Gemini 没有 fast 标识，所以绝不写出这样的标识。Gemini 4 Neon 的标识从 `low` 到 `xhigh`，没有 `max` 或 `fast` 版本，所以它的席位跑在它的最高档 `gemini-4-neon-xhigh`。评审类角色里的 Gemini 4 Neon 条目有自己的目标档位，即 `xhigh` 按预算移动后的结果：`large` 保持 `gemini-4-neon-xhigh`，`medium` 写 `gemini-4-neon-high`，`small` 写 `gemini-4-neon-medium`。

**(c) 展示角色并确认。** 展示每个角色和它的模型，把不在检测集合里的真实标识标为需要选择。同时列出第 2 步删掉的每一行。问用户是照单接受，还是修改某些角色。可选项是检测到的、不高于 `xhigh` 的模型，再加 `inherit-parent` 和 `auto`（两者含义相同：这个角色跑在父会话的聊天模型上，Auto 用户就是靠这个继续用 Auto）。优先用 AskQuestion，不用自由文本。评审类角色（arena runners、interrogate reviewers）的值是一个列表，每个条目（包括别名条目）跑一个子代理，所以列表长度决定数量。`arena cross-judge pool` 也是列表，但 Arena 只跑一个裁判。它只尝试与父会话不同厂商的值，按列表顺序，所以按偏好排序。Fable 和其他 Claude 模型是同一家厂商。`inherit-parent` 或 `auto` 值永远不当裁判。`swarm workers` 是每个 worker 的默认模型，除非某次比拼或对比给每一组指定了别的模型。

##### 4. 校验

写入的每一个真实标识都必须在检测集合里，并且不高于 `xhigh`。`inherit-parent` 和 `auto` 总能通过。如果某个选中的真实标识不可用，停下来重新问。

##### 5. 写入规则

写入 `~/.cursor/rules/pstack-models.mdc`，包含 `alwaysApply: true`、`# defaults: 3` 一行、一个写明所选标签及其对应档位的 `# budget` 行，以及每个角色一行，角色标签和 poteto-mode 用的一致。覆盖整个文件，让重跑保持幂等。样式：

```
---
description: pstack per-role model choices (overrides skill defaults)
alwaysApply: true
---
# pstack model configuration. One line per role. Delete a line to fall back to the skill default.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit Task `model` and spawn `generalPurpose`). Alias entries in a panel list still count toward its fan-out.
# defaults: 3
# budget: large (xhigh)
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

##### 6. 确认

告诉用户规则已写入，并且对新会话生效。重跑这个 skill 会更新它。

##### 7. 提供验证 skill（可选）

检查项目里有没有驱动真实应用来取证的办法（一个 `verify-*` skill，或现成的测试工具）。如果没有，问一次：“want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill.”（要不要一个项目本地的验证 skill，让 Agent 像用户一样驱动应用、证明改动有效？我可以用 `/create-verification-skill` 生成一个。）用户说要，就调用 `/create-verification-skill`（无论 pstack 装在 workspace、用户目录还是插件里，都能找到）。用户说不要，就继续，不要强推。

##### 8. 提供形式化验证 skill（可选）

检查项目里是否已经有形式化验证 skill（一个对代码跑模型检查器、证明或其他验证器的项目 skill）。如果没有，问一次：“want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with /create-formal-verification-skill.”（要不要一个形式化验证 skill，让 Agent 证明代码的某个关键性质在范围内的每一种情况下都成立，而不只是测试覆盖到的情况？我可以用 `/create-formal-verification-skill` 生成一个。）用户说要，就调用 `/create-formal-verification-skill`（无论 pstack 装在 workspace、用户目录还是插件里，都能找到）。用户说不要，就继续，不要强推。

## 英文原文

::: details 展开英文原文（skills/setup-pstack/SKILL.md）
<<< @/upstream/skills/setup-pstack/SKILL.md{md}
:::
