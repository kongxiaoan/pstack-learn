---
title: 在 Claude Code 里用 pstack
---

# 在 Claude Code 里用 pstack <Badge type="info" text="docs/harness/claude-code.md" />

> pstack 的 skill 是按 Cursor 写的。这份适配表告诉 Claude Code 里的 Agent：每个 Cursor 的工具名、字段、模型标识、路径，在 Claude Code 里该换成什么。在 Claude Code 里跑 pstack，每个会话读一次。

## 导读

### 它解决什么问题

pstack 的 skill 文本里到处是 Cursor 的名字：`Task`、`AskQuestion`、`subagent_type: generalPurpose`、`claude-opus-5-5-xhigh-fast`、`~/.cursor/rules/`。直接拿到 Claude Code 里跑，会出现几类问题：

- 工具名对不上。Claude Code 里没有 `Task`，下派子代理的工具叫 `Agent`。
- 字段值被拒。Claude Code 的 `Agent` 工具只接受 `opus`、`sonnet`、`haiku`、`fable` 这几个模型值，传 `claude-opus-5-5-xhigh-fast` 会直接报错。
- 路径找不到。规则文件、插件目录、对话记录的位置都不一样。
- 碰到 Cursor 独有的功能（Automations、Bugbot、云端代理），Agent 卡住或者反复重试。

一种做法是给 Claude Code 维护一套单独的 skill。pstack 没这么做，而是写了这一份翻译表：skill 正文保持 Cursor 的写法，Agent 读一次这张表，遇到 Cursor 名字时自己换算。

### 在 pstack 里的位置

- **谁读它**：在 Claude Code 里运行 pstack 的 Agent，每个会话读一次。[README](/entry/readme) 安装一节里提到的“Claude Code 适配器”就是它。
- **它影响谁**：几乎所有 skill。最关键的是 [poteto-mode](/entry/poteto-mode) 的“子代理”一节（模型和字段怎么传）、[setup-pstack](/skills/setup-pstack)（规则写到哪、怎么写）、[poteto-agent](/agents/poteto-agent)（frontmatter 里的 Cursor 模型标识不能漏到 API）。
- **怎么装进 Claude Code**：README 说，Claude Code 安装的是仓库根目录 `harness/pstack/` 下生成的一份副本，由 `scripts/generate-pstack-harness-trees.mjs` 生成，CI 会检查它是否最新。

### 运作流程

Agent 读完这份表后，遇到 Cursor 名字就按六张表换算：

1. **工具**：`Task` → `Agent`，`AskQuestion` → `AskUserQuestion`，todo 列表 → `TodoWrite`，运行另一个 pstack skill → 直接 `Read` 它的 `SKILL.md`。
2. **子代理字段**：`generalPurpose` → `general-purpose`，`poteto-agent` → `pstack:poteto-agent`，`readonly: true` → `Explore`，`environment: "cloud"` → `isolation: "worktree"`，`resume` → 开新代理、把旧结果贴进任务说明。
3. **模型**：`claude-opus-5-5-xhigh` → `model: "opus"` 加 `effort: "xhigh"`，去掉 `-fast`；Gemini 这类非 Claude 模型 → 省略 `model`，用会话模型。
4. **setup-pstack**：规则写到 `~/.claude/rules/pstack-models.md`。
5. **路径**：`.cursor/` → `.claude/`，`.mdc` 规则 → `CLAUDE.md`。
6. **Cursor 独有功能**：在回复里写一行 `Skipped in Claude Code: <step>. <reason>.`，接着走下一步。

开头还有两条兜底规则：Cursor 字段在表里没有对应行，就去掉它并说明；永远不要传工具 schema 会拒绝的字段或值。

### 一个例子

用户在 Claude Code 里输入：

```
/pstack:poteto-mode 修一下 #88，结算页金额偶尔显示成 NaN。
```

Agent 读了 `poteto-mode`，又读了这份适配表。Bug fix 剧本第 3 步要求“用 `bug-fix` 模型下派实现，默认 `claude-opus-5-5-xhigh-fast`”。它的做法：

1. 先找规则。Claude Code 每个会话都会加载 `~/.claude/rules/pstack-models.md`，所以角色行已经在上下文里。假设 `bug-fix` 那行是 `opus xhigh`。
2. 剧本要求的是 `Task(subagent_type: "poteto-agent", model: ..., run_in_background: true)`。换算后变成：

   ```
   Agent(
     subagent_type: "pstack:poteto-agent",
     model: "opus",
     effort: "xhigh",
     prompt: "Read <pstack>/skills/poteto-mode/worker.md before anything else. ..."
   )
   ```

   `run_in_background` 删掉，因为 Claude Code 的子代理默认就在后台跑。`model` 和 `effort` 必须显式传，否则 `poteto-agent` 文件里的 Cursor 标识会被送到 API。
3. 开 PR 用 `gh pr create`。这不算跳过，所以不写那一行。
4. 之后用户让它盯这个 PR。假如某个步骤要求“等 Bugbot 跑完再看评论”，而这个 PR 上没有任何 Bugbot 检查或评论，Agent 在回复里写一行 `Skipped in Claude Code: wait for Bugbot. The PR has no Bugbot check.`，然后继续下一步，不停、不问、不重试。

### 设计上值得学的地方

1. **一张翻译表，而不是两套 skill。** 60 个 skill 只维护一份正文，差异全部集中在这一个文件里。新增一个 Cursor 名字，只改一行表。
2. **跳过也有格式。** Cursor 独有功能不是默默略过，而是固定一行 `Skipped in Claude Code: <step>. <reason>.`。用户能看到哪些步骤没跑；后面步骤需要的产物（URL、密钥）留占位符，并在这一行里点名。同时明确“不要停、不要问、不要重试”，避免 Agent 卡在一个永远做不到的步骤上。
3. **防止错误值进 API。** “永远不要传工具 schema 会拒绝的字段或值”和“每次启动 `pstack:poteto-agent` 都传 `model` 和 `effort`”，都是针对真实报错写的规则。翻译表不只是改名，还要堵住默认值泄漏的路径。

## 中文译文

# Claude Code 里的 pstack

pstack 的 skill 用的是 Cursor 的名字。在 Claude Code 里，每个会话读一次这个文件，然后用下面的表把 skill 里的每个 Cursor 名字对应过来。`<pstack>` 指存放 `skills/` 和 `docs/` 的那个文件夹。某个 Cursor 字段在表里没有对应行，就去掉它，并说明。永远不要传工具 schema 会拒绝的字段或值。

## 工具

| Cursor | Claude Code |
| --- | --- |
| `Task` | `Agent` |
| `AskQuestion` | `AskUserQuestion`。在 `-p` 模式下没有这个工具，所以用纯文本提问。 |
| 打开 todolist，或者把步骤抄进 todolist 工具 | 会话提供 `TodoWrite` 就用它。否则把清单写在回复里，每到一个阶段更新一次。 |
| 运行另一个 pstack skill（`/name` 或“the **name** skill”） | 用 `Read` 读 `<pstack>/skills/<name>/SKILL.md`，照着做。`Skill` 工具会拒绝大多数 pstack skill。告诉用户输入它时，写 `/pstack:<name>`。 |
| `Grep`、`Glob` | 会话里没有 `Grep` 或 `Glob` 时，用 `Bash` 跑 `rg`。 |

## 子代理字段

| Cursor | Claude Code |
| --- | --- |
| `subagent_type: generalPurpose` | `subagent_type: "general-purpose"` |
| `poteto-agent`、`comment-sicko` | `pstack:poteto-agent`、`pstack:comment-sicko` |
| `poteto-agent` 文件里的 `model:` 行 | 它写的是一个 Cursor 模型标识。每次调用 `Agent` 启动 `pstack:poteto-agent` 时，都传 `model` 和 `effort`，按“模型”表换算，这样那个标识永远不会到达 API。 |
| `readonly: true` | `subagent_type: "Explore"`。它保留了 `Bash`，所以任务说明里还要写“不要编辑文件”，事后你再检查 `git status`。 |
| `readonly: false` | `general-purpose`。它保留会话的 MCP 服务器。 |
| `environment: "cloud"` | `isolation: "worktree"`。写明 worker 要 check out 的分支或提交。 |
| `environment: "local"` | 省略。 |
| `cloud_base_branch: <b>` | 告诉 worker 先 check out `<b>`。 |
| `run_in_background: true` | 省略。子代理默认在后台运行，完成时会通知你。 |
| `resume` | 启动一个新代理，把之前的结果贴进它的任务说明。 |
| `file_attachments` | 在任务说明里列出路径。 |

## 模型

| Cursor | Claude Code |
| --- | --- |
| `claude-<family>-<version>-<effort>[-fast]`，比如 `claude-opus-5-5-xhigh` | `model: "opus"` 和 `effort: "xhigh"`。`model` 只接受 `opus`、`sonnet`、`haiku`、`fable`。去掉 `-fast`。 |
| `gemini-*` 或其他非 Claude 的模型标识 | 省略 `model`，让代理跑在会话模型上，并说明。 |
| `auto` 或 `inherit-parent` | 省略 `model`。 |
| `pstack-models.mdc` 规则，`~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md`。Claude Code 会把它加载进每个新会话，所以它的角色行已经在上下文里了。如果不在，就读这个文件。如果文件不存在或者缺了该角色的那一行，用 skill 的默认标识。 |
| 角色值 `<model> <effort>`，比如 `opus high` | `model: "opus"` 和 `effort: "high"`。 |

## setup-pstack

Claude Code 会把 `~/.claude/rules/` 下的每个 `.md` 文件加载进每个新会话，所以 `setup-pstack` 把它的规则写在那里。按它的步骤走，做以下改动：

- 检测。检测到的模型，就是 `Agent` 工具 schema 列出的 `model` 值，每个配上它的某个 `effort` 值。把一个真实模型写成 `<model> <effort>`，比如 `opus xhigh`。effort 是最后一个词，所以预算那一步照原样就能用。
- 默认值。用上面的行换算每个默认标识：`claude-opus-5-5-xhigh-fast` 是 `opus xhigh`，`claude-opus-5-5-high-fast` 是 `opus high`，`claude-fable-5-2-high` 是 `fable high`，`gemini-4-neon-xhigh` 是 `inherit-parent`。
- 写入。写 `~/.claude/rules/pstack-models.md`，不要 frontmatter，接着是注释行、`# budget` 行，以及第 5 步里每个角色一行。覆盖整个文件。永远不要把角色行写进 `CLAUDE.md` 或 `AGENTS.md`。

## 路径

| Cursor | Claude Code |
| --- | --- |
| `.cursor/skills/`、`~/.cursor/skills/` | `.claude/skills/`、`~/.claude/skills/` |
| `~/.cursor/plugins/`、`.cursor-plugin/plugin.json` | `~/.claude/plugins/`、`.claude-plugin/plugin.json` |
| `.cursor/rules/*.mdc`，始终生效的规则 | `CLAUDE.md`；没有 `CLAUDE.md` 时用 `AGENTS.md`。Claude Code 从不读 `.mdc` 文件。模型规则是例外，见“模型”。 |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | 该文件存在时，用 `<pstack>/<path>`。插件随附 skill、`docs/guide/` 和 `README.md`。读本地副本，永远不要去网上抓。用户需要链接时，把 URL 给用户。 |
| `~/.cursor/projects/<slug>/agent-transcripts/` 里的对话记录 | `~/.claude/projects/<slug>/<session>.jsonl`。slug 是工作区路径，把每个 `/` 和 `.` 换成 `-`，所以 `/Users/you/proj` 是 `-Users-you-proj`。直接位于那个文件夹下、最新的那个 `.jsonl` 是当前会话。它的 `<session>/subagents/` 文件夹里是子代理的对话记录。只读这个工作区的文件夹。 |

## Cursor 独有的功能

Claude Code 没有 Cursor Automations、Bugbot、Cursor 云端代理，也没有内置的 PR 工具。某一步需要其中之一时，在回复里写一行 `Skipped in Claude Code: <step>. <reason>.`，然后进入下一步。不要停，不要问，不要重试。后面某一步需要被跳过那一步产出的东西（比如一个 URL 或一个密钥）时，留一个占位符，并在那一行里点名。

| Cursor | Claude Code |
| --- | --- |
| Cursor Automations：routine、`update_state` routine 调用、`api2.cursor.sh/automations` webhook、routine 唤醒，以及 `SendToUser` 密钥请求 | 用那一行说明后跳过。 |
| Bugbot | Bugbot 在 GitHub PR 上的评论就是普通的审查线程，所以用该步骤给出的代码托管平台命令来分诊。如果 PR 上没有 Bugbot 检查或评论，跳过启动、等待或配置 Bugbot 的步骤。 |
| Cursor 云端代理 | `environment: "cloud"` 对应到一个 worktree，见“子代理字段”。跳过需要云端代理本身的步骤，比如看它的仪表盘状态，或者用它自己的机器。 |
| 内置 PR 工具 | 用该步骤给出的代码托管平台命令，比如 `gh pr create`。这不算跳过，所以不写那一行。 |

## 英文原文

::: details 展开英文原文（docs/harness/claude-code.md）
<<< @/upstream/docs/harness/claude-code.md{md}
:::
