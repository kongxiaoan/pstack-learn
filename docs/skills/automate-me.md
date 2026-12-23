---
title: 把我的习惯写成 skill
---

# 把我的习惯写成 skill <Badge type="info" text="automate-me" />

> 从你的历史会话里挖出你反复表达的工作偏好，再问你几个问题，生成或更新一个属于你自己的 `-mode` skill（比如 `jay-mode`），让 Agent 按你的方式干活。

## 导读

### 它解决什么问题

[`poteto-mode`](/entry/poteto-mode) 是一个人的风格。你有你自己的：回复要多短，什么时候下派子代理，“做完”意味着跑过测试还是要在真实应用里点一遍，commit 怎么写。这些偏好平时散落在你对 Agent 的一次次纠正里，每个新会话都要重说一遍。

直接让你描述自己的风格效果很差，人说不全，也说不准。这个 skill 先从你的历史里读出来，再拿去问你“这真的是你吗”。

### 在 pstack 里的位置

- 操作者手动调用：`/automate-me`，或 `/automate-me update my mode skill with everything since its last edit`。
- 它编排三件事，不替代任何一件：
  - 自己做的挖掘（第 1 步），下派多个子代理并行铺开；
  - Cursor 内置的 `create-skill`，负责写 skill；
  - [`unslop`](/skills/unslop)，负责文字。
- 子代理的推理档位按 [`poteto-mode`](/entry/poteto-mode) 的 Subagents 一节来选。
- 和 [`recall`](/skills/recall) 区分：把习惯沉淀成长期 skill 归 `automate-me`。
- 只想沉淀一条具体流程（比如“我怎么写 commit message”），用普通的 `create-skill`，不用它。

### 运作流程

0. **查有没有现成的。** 有就默认进入更新模式：只挖上次修改之后的历史，问“有什么变了”，在原文件上改。
1. **挖历史。** 只读当前工作区的 `agent-transcripts/` 目录，绝不跨工作区读别的项目。把最近 2 到 4 周切成 3 段，每段一个子代理，按六类信号找模式。至少在两段里出现的才算高置信度。
2. **直接问。** 用 `AskQuestion` 给一两道多选题，每题 4 到 6 个选项，最后一道开放题兜底。不要一口气问 20 个问题。
3. **聚类。** 按回复风格、自主程度、子代理、验证、流程等分节，只留有内容的节。
4. **起草。** 用 `create-skill` 写，默认放在 `.cursor/skills/<handle>-mode/SKILL.md`，`disable-model-invocation: true`。
5. **打磨。** 用 unslop 过每一行，给用户看，反复改。删得狠一点。
6. **合入。** 在基于 main 的 worktree 里提交并开 PR，不直接推 main。

### 一个例子

操作者叫 Lin，第一次运行：

```text
/automate-me
```

Agent 没找到已有的 `lin-mode`。三个子代理分别读了最近三周的会话记录，汇总出：

- 三段都出现：“回复先给结论，别超过 10 行”。
- 两段出现：“UI 改动必须截图证明，不接受只跑单测”。
- 只在一段出现：“用 tab 不用空格”。单次出现，丢掉。

然后弹出一道多选：“哪些方面对你最重要？”Lin 选了“验证”和“PR 流程”。追问一道：“PR 你通常要求？”选项有“一个 PR 只做一件事”“必须写 `## Why`”“先开 draft”等。最后一道开放题，Lin 补了一句“别替我做产品决定”。

生成的 `.cursor/skills/lin-mode/SKILL.md` 只有四节：回复风格、自主程度、验证、PR 流程。没有“沟通清晰”这种空节。PR 开出来，Lin 像审代码一样审它。

### 值得学的地方

- **挖掘只限当前工作区。** 明确禁止跨 `~/.cursor/projects/*/` 读取，因为那会读到无关项目的私人对话。隐私边界写进了流程。
- **跨片段交叉验证。** 历史切成三段，只出现在一段里的信号通常丢掉。这是防过拟合的简单统计手段。
- **评估靠“像不像你”。** 它直接说明这类主观产出不适合跑基准测试循环，让用户凭感觉判断就行。知道什么时候不需要严格评估，也是一种判断。

## 中文译文

### frontmatter

| 键 | 原文 | 译文 |
|---|---|---|
| `name` | `automate-me` | `automate-me` |
| `description` | Use for "automate me", "create/update/refresh my -mode skill", "turn/capture my preferences or working style into a skill", or wanting agents to follow how the user works. Drafts or revises a personal -mode skill via create-skill + unslop, optionally pulling fresh evidence from recent transcripts. | 用于“automate me”“创建、更新或刷新我的 -mode skill”“把我的偏好或工作风格变成、沉淀成一个 skill”，或者希望 Agent 按用户的方式干活。通过 create-skill 加 unslop 起草或修订一个个人 -mode skill，可选地从最近的会话记录里拉取新证据。 |
| `disable-model-invocation` | `true` | 模型不会自己加载它，只能被点名调用。 |

### Automate me

一个引导式流程，把用户的工作习惯变成一个 Agent 会遵循的 skill。产出是一个为他们量身定制的 `-mode` skill（例如 `jay-mode`、`priya-mode`）。

这个 skill 编排另外三件事：一次内联的挖掘（见第 1 步），Cursor 内置的 `create-skill`（负责写），以及 **unslop** skill（负责文字纪律）。它负责排顺序，不替代它们。

#### 流程

##### 0. 检查有没有现成的 skill

递归查找与用户 handle 匹配的 `.cursor/skills/**/*-mode/SKILL.md` 和 `~/.cursor/skills/*-mode/SKILL.md`。mode skill 可能放在个人分类目录里（`.cursor/skills/<handle>/`），不一定在顶层。如果找到了，用 `AskQuestion` 确认意图（除非用户已经说了“update my skill”之类的话）：

- 更新现有 skill（重复运行时的默认选项）
- 从头开始（少见，做之前先问为什么）

更新模式会改变后续流程：
- 第 1 步只挖这个 skill 上次修改之后的历史（`git log -1 --format=%cI <path>`）。
- 第 2 步问的是什么变了或缺了什么，而不是从零开始要捕捉什么。
- 第 4 步在原文件上修改。用户没有反驳过的小节保留。有新证据的小节修订。只有真正新的规则才加新小节。

##### 1. 挖掘他们的历史

并行铺开之前，先定位当前工作区的会话记录。系统提示里写着这个工作区的 `agent-transcripts/` 目录。只用这个路径。不要在 `~/.cursor/projects/*/` 下通配查找。那会越过工作区边界，读到无关项目的私人对话。

在这个范围内调查最近的 Agent 对话，找反复出现的模式。把历史切片，并行跑多个子代理（例如最近 2 到 4 周，切成 3 段，让每段都有足够的材料）。按 **poteto-mode** skill 的 Subagents 一节，为每个子代理按任务挑推理档位。每个负责一段的挖掘子代理，从父会话给出的、限定在工作区内的路径读取会话记录，寻找下面这些信号，并返回一份简短的结构化列表，列出它看到的模式和证据出处。默认值得找的信号：

- 回复偏好（长度、语气、格式、“说简单点”这类纠正）
- 下派习惯（子代理、模型、专门的工作流、并行度）
- 验证态度（“做完”意味着什么，单元测试还是真实复现，审查者）
- 代码和文字纪律（风格、引用的原则、lint 和格式化工具）
- 流程惯例（worktree、commit、PR、审查和合并工具）
- 元偏好（任务中途修 skill，提议新 skill）

把一个信号提升为规则之前，跨片段交叉核对。在 2 段及以上出现的模式是高置信度的。孤立的信号很弱，通常丢掉。

##### 2. 直接问用户

挖掘会漏掉那些还没出现过的意图。用 `AskQuestion` 工具（结构化多选），不要让用户从头打字。

形式：一到两道题，每题 4 到 6 个选项，分类题用 `allow_multiple: true`。先问宽的（“哪些方面对你最重要？”），再针对选中的方面追问具体选项。结构化问答之后，再问一道开放的聊天问题，捕捉选项漏掉的东西。

不要一口气抛出 20 个问题。

##### 3. 把发现聚类

把汇总的信号分组成小节。常见的小节（只用适用的）：

- **回复风格**：长度、语气、格式。
- **自主程度**：不问就做到什么程度，MCP 工具的使用。
- **先理解**：界定或调查一个改动时，先用哪些 skill。
- **子代理**：默认做法、并行度、模型与任务的匹配、专门的工作流。
- **文字和代码纪律**：原则、lint 工具、风格指南。
- **审查和验证**：复现态度、验证用的 skill、实机测试工具。
- **流程**：git worktree、commit、PR、审查和合并工具。
- **Skill**：写 skill 的习惯，先修 skill，提议新 skill。

**poteto-mode** skill 展示了形态。读它是为了把握粒度。不要照抄它的内容。用户的规则和 poteto-mode 的不一样。

##### 4. 起草 skill

用 Cursor 内置的 `create-skill` skill 来写这个 skill。放置规则：

- 路径：保留现有 mode skill 的分类目录。新建 mode 时，如果仓库里已经有这个 handle 的个人分类目录，用 `.cursor/skills/<handle>/<handle>-mode/SKILL.md`。否则默认放在项目里的 `.cursor/skills/<handle>-mode/SKILL.md`（如果用户想要个人 skill，就放在 `~/.cursor/skills/<handle>-mode/`）。
- Handle：用户的名字或他们选的标识。
- Frontmatter 的 `description`：触发条件写成他们的名字 + `/<handle>-mode` + “按他们的风格工作”，不要写成“写代码”“审 PR”这类泛泛的关键词。
- Frontmatter 格式：遵循 `create-skill` 的 YAML 规则。`description` 保持为一个 YAML 标量。标点或换行需要时，加引号，或者用 `description: >-` 加缩进的续行。
- Frontmatter 默认写 `disable-model-invocation: true`。只有用户明确希望他们的 mode 在每一轮都生效时才去掉。

##### 5. 打磨文字

对每一行应用 **unslop** skill 和 `create-skill` 的写作准则。

把草稿给用户看，收集反馈。预期要改好几轮。删得狠一点。mode skill 不是使用手册。

##### 6. 合入

在基于 main 的 worktree 里工作。提交并开 PR。不要直接推到 main。

#### 护栏

- **不要过拟合到一次对话。** 一个偏好说过一次、另一次又被推翻，就是噪声。要有多次出现才写进去。
- **不要耍聪明。** 复述其他 skill 的内容、发明比喻、为 Agent 读者写“诗意”的文字，只有成本没有收益。保持可操作。
- **引用，不内联。** 用户依赖的其他 skill 以路径引用的形式出现，不粘贴摘录。他们在别处维护的原则文档也一样。
- **小节保持最少。** 只有用户在某方面有具体的、非默认的规则时，才加这个小节。“沟通清晰”不是一个小节。“段落要短。比较选项时用表格。只有条目真正并列时才用列表。”才是。
- **称呼保持通用。** 祈使句里用“the user”或“the human”，不用作者的名字。
- **不要强求对称。** 如果用户没有值得写下来的流程规则，整个 Process 小节就跳过。

#### 评估

`-mode` skill 是主观产出。`create-skill` 那种测试、迭代的基准循环在这里没用。让用户凭感觉判断：读起来像他们吗？漏了什么吗？然后就上线。

只有当 skill 的触发准确率在实际使用中成了问题，才跑 description 优化循环。

#### 什么时候不用

- 用户想要的是针对某个任务的 skill（不是工作习惯）：只用 `create-skill`，不需要挖掘。
- 用户想捕捉一个窄的工作流（例如“我怎么写 commit message”）。那是普通 skill，不是 mode skill。

## 英文原文

::: details 展开英文原文（skills/automate-me/SKILL.md）
<<< @/upstream/skills/automate-me/SKILL.md{md}
:::
