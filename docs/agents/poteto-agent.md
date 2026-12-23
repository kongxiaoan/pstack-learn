---
title: poteto-agent
---

# poteto-agent：/poteto-mode 下派的子代理 <Badge type="info" text="poteto-agent" />

> 主会话跑 `/poteto-mode` 时，剧本步骤里要下派的写代码、跑腿的子代理，都用这个代理类型启动。它开工前先完整读一遍 `poteto-mode`，保证子代理和主会话按同一套规则干活。

## 导读

### 它解决什么问题

主会话加载了 `poteto-mode`，知道原则、剧本、模型规则。但用 `Task` 启动一个普通的 `generalPurpose` 子代理时，子代理的上下文里什么都没有。它会按自己的习惯写代码：加一堆注释、顺手重构、说“应该能用”就交差。frontmatter 的 description 说得很直接：用 `generalPurpose` 代替它，就跳过了那次阅读，会跑偏（drift）。

`poteto-agent` 是一层很薄的包装。它的正文只做一件事：让子代理在干任何活之前，先找到并完整读一遍 `poteto-mode/SKILL.md`，包括里面的原则索引。读完之后，用到哪条原则再去读对应的 `principle-*` 叶子 skill。

### 在 pstack 里的位置

- **谁启动它**：收到 `/poteto-mode` 的主会话。[poteto-mode](/entry/poteto-mode) 的“子代理”一节规定，剧本步骤里直接启动的子代理一律用 `subagent_type: "poteto-agent"`。
- **启动指令长什么样**：第一行是 `Read <path>/worker.md before anything else.`，指向 [worker.md](/agents/worker)；其余写目标、任务，加上 `poteto-mode/SKILL.md` 的绝对路径。
- **它不做什么**：不跑剧本，不维护 todo 列表，不负责下派。这些都归主会话。
- **模型**：frontmatter 钉死 `claude-opus-5-5-xhigh-fast`。所以当角色配置是 `inherit-parent` 或 `auto` 时，`poteto-mode` 要求改用 `generalPurpose`，不然就没法跟父会话同模型。
- **在 Claude Code 里**：类型名是 `pstack:poteto-agent`，每次启动都要显式传 `model` 和 `effort`，免得 Cursor 的模型标识被送到 API。见 [Claude Code 适配](/entry/harness-claude-code)。

### 运作流程

1. 主会话按剧本走到某一步，比如 Bug fix 第 3 步“下派实现”。
2. 主会话用 `Task` 启动 `poteto-agent`，`run_in_background: true`，在启动指令里写上 `worker.md` 那一行、目标、任务，以及 `poteto-mode/SKILL.md` 的绝对路径。
3. 子代理先读 `worker.md`，再用父会话给的绝对路径读 `poteto-mode/SKILL.md` 全文。
4. 没给路径：先不干别的，在 `~/.cursor/plugins/` 下找路径以 `skills/poteto-mode/SKILL.md` 结尾的文件。找到多份，看各自 `.cursor-plugin/plugin.json` 里的 `version`，用最高的那份。一份都没有，就停下来告诉父会话。
5. 干活。应用某条原则时，去读对应的 `principle-*` 叶子 skill（路径是 `poteto-mode` 所在目录的 `../principle-<title>/SKILL.md`）。
6. 交回报告。下一轮修复、重试，默认由主会话开一个新的 `poteto-agent`，只有依赖它身上搬不走的状态时才恢复它。

### 一个例子

用户输入：

```
/poteto-mode 把 packages/billing 里所有 moment 的用法换成 date-fns，行为保持不变。
```

主会话匹配到 Refactoring 剧本，扫了一遍发现有 23 处调用，决定拆成两批下派。其中一批的启动指令：

```
Read /Users/dev/.cursor/plugins/pstack/skills/poteto-mode/worker.md before anything else.

目标：billing 包不再依赖 moment，日期行为不变。
任务：迁移 packages/billing/src/invoice/ 下的 11 处 moment 调用。先写一个 codemod，再用它改。
验收：billing 的单元测试全过，codemod 脚本提交进 scripts/。
poteto-mode：/Users/dev/.cursor/plugins/pstack/skills/poteto-mode/SKILL.md
```

子代理的行为：

1. 读 `worker.md`，知道验收标准只有两条，不自己加关卡。
2. 读 `poteto-mode/SKILL.md` 全文。看到原则索引里的 **Build the Lever**，再去读 `../principle-build-the-lever/SKILL.md`，于是先写 codemod，不手改。
3. 改完跑测试，报告里写：“[Build the Lever](/principles/build-the-lever)：没有手改 11 处，写了 `scripts/moment-to-date-fns.ts`，审查者可以重跑。”

如果主会话用的是 `generalPurpose`，第 2 步就不会发生，子代理多半直接手改，报告里也不会有原则引用。

### 演变：这个文件改了 6 次

`agents/poteto-agent.md` 正文只有一段，但它在 cursor/plugins 仓库里创建之后又改了 6 次。每次改动都对应一个真实故障，是理解 pstack 子代理设计最好的材料。

| 日期 | 提交 | 改了什么 |
|---|---|---|
| 2026-05-23 | `24bd6eb8` Add pstack plugin | 创建。description 写的是“`/poteto-mode` 以及任何要求 poteto 风格的请求的路由目标（Routing target）”，并且“恢复这个对话已有的 `poteto-agent`，不要再启动一个兄弟代理” |
| 2026-08-02 | `99559f2f`（#187） | frontmatter 加 `is_background: true` |
| 2026-10-03 | `23e4138d` | “恢复已有的”改成“每个新任务启动一个新的 `poteto-agent`，只在 poteto-mode 子代理一节列出的严格情况下恢复” |
| 2026-10-12 | `2bd5dd4f`（#575） | 从“路由目标”改成“下派的子代理” |
| 2026-10-12 | `364a77eb`（#577） | 加一句：用父会话给的绝对路径 |
| 2026-10-13 | `b93e8117`（#597） | 加上没给路径时的搜索规则和多份副本的选择规则 |
| 2026-11-16 | `2f87c854`（#1249） | frontmatter 加 `model: claude-opus-5-5-xhigh-fast` |

下面细讲关键的三次。

#### #575：从“路由目标”改成“下派的子代理”

起因是 issue #357。有人在 Cursor 的 Cloud Agent 里输入 `/poteto-mode fix issue ...`。主会话读了 `poteto-mode`，匹配到 Bug fix，然后照着 `poteto-agent` 的描述，“路由”给了一个 `poteto-agent` 子代理，让它跑整个剧本，自己就结束了这一轮。

问题在于嵌套。Cloud Agent 只允许从主代理往下一层，那个子代理已经在第一层，没有 Task 工具。事后翻它的记录：

- `todo_write` 调了 5 次，每次都是 `success: false`，todo 列表是空的。
- Task 调用 0 次。子代理的思考原文是：“没有 Task 工具，没法下派子代理，我自己来调查和修复。”
- 剧本要求派 `how`、`why` 子代理，它改成自己读 skill；要求派 Comment Sicko，没派；`/deslop`、`interrogate` 都没跑。
- 没有 PR 工具，退回到 GitHub MCP，PR 开成了草稿。

修复本身是对的，但剧本的外壳几乎全没执行，而父会话只看到一句“完成”。

#575 把角色翻了过来：收到 `/poteto-mode` 的对话是主会话，自己跑剧本、自己维护 todo 列表、所有 Task 都由它发起；`poteto-agent` 只是主会话在运行中下派出去的子代理。description 改成“在 `/poteto-mode` 运行期间下派的子代理……用于下派，不用作 `/poteto-mode` 本身的运行者”，正文加了“你是它下派的子代理之一”。PR 的测试计划里，作者启动一个子代理让它列出自己的工具，确认它的直接工具列表和动态工具目录里都没有 Task，而父会话有。

PR 里还有一个取舍：issue 建议在 `SKILL.md` 里写“Cloud Agent 上只有主代理能下派”，PR 没采纳，理由是“这条规则不依赖运行面”。不管在哪个宿主上，让主会话跑剧本都是对的，没必要绑一个具体平台的限制。

#### #577：父会话传绝对路径

起因是 issue #527。pstack 的叶子 skill 都设了 `disable-model-invocation: true`，Agent 的 skill 目录里看不到它们的路径。`poteto-mode` 只用光名字提到叶子 skill，比如 `unslop`、`principle-laziness-protocol`。主会话还能凑合，启动出来的 `poteto-agent` 连 `poteto-mode` 本身在哪都不知道，只能搜，搜不到就在没有规则的状态下开工。

修法是两句话：

- `poteto-mode/SKILL.md` 标题下加一行：随附的 skill 在本文件的 `../<name>/SKILL.md`，所以每个 `poteto-agent` 提示词里都写上本文件的绝对路径。
- `poteto-agent.md` 加一句：用父会话给你的绝对路径。

PR 说明里解释了为什么没采用更早的方案（#532）：那个方案让子代理“从代理文件所在目录”推算路径。但子代理拿到的是代理文件的正文，作为提示词，它根本不知道这个文件在哪个目录。所以只能由父会话把路径直接传下来。

测试做法：把插件复制到一个模仿安装缓存布局的目录，启动 `poteto-agent`，只给 `poteto-mode` 的绝对路径。任务需要用到 `unslop` 和懒惰协议。子代理读了 `poteto-mode`，然后直接读了 `../unslop/SKILL.md` 和 `../principle-laziness-protocol/SKILL.md`，没有任何搜索，文件访问时间和它的报告吻合。两次都通过。

#### #597：没给路径时怎么找

#577 解决了“父会话记得传路径”的情况，但父会话不一定记得。#597 补上兜底：

- 没给路径时，在干任何别的活之前，先在 `~/.cursor/plugins/` 下找路径以 `skills/poteto-mode/SKILL.md` 结尾的文件。
- 匹配到多份（比如插件缓存里有两个版本目录，或者 `local/` 下还有一份），用 `.cursor-plugin/plugin.json` 里 `version` 最高的那份。
- 你的 skill 目录里看不到这个 skill，这不代表 pstack 没装。
- 一份都找不到，停下来告诉父会话。

为什么按后缀搜？更早的 #569 提过一个 `find` 兜底，但它把安装布局写死了。按后缀匹配不依赖具体布局。

#597 附了对照实验。每次运行都把代理正文当指令，给同一个小的只读任务，不给路径，并且把 pstack 从工作区移走，让 skill 只存在于已安装的插件缓存里（这是用户机器上的常态）。然后翻记录里的工具调用：

| 代理正文 | 模型 | 是否读了 `poteto-mode` |
|---|---|---|
| main（改动前） | 默认 | 2 次中 1 次。一次只搜了工作区，没用 skill 就回答了；另一次在读完任务文件、搜完代码之后才找到 skill |
| main（改动前） | Grok 4.7 | 2 次中 2 次，在任务之前，但各搜了 4 次 |
| 本 PR | 默认 | 2 次中 2 次，搜 1 次就找到，在开始分析之前读了 skill |
| 本 PR | Grok 4.7 | 2 次中 2 次，在任务之前，搜 1 次 |

“多份取最高 version”这条另做了实验：在已安装的副本旁边放一份内容相同、但 `version` 是 0.15.30（原来是 0.15.21）的副本，并故意让它的文件时间更旧、文件夹名排序更靠后，这样随手挑一份的做法会选错。两次运行都比较了两份 `plugin.json` 的版本，只读了 0.15.30 那份 `SKILL.md`。

PR 也写明了没测的东西：`~/.cursor/plugins/` 以外的安装位置、Windows；而且运行时是把正文放进提示词，而不是用已安装的代理类型，因为正在运行的会话只在启动时加载代理定义。

### 设计上值得学的地方

1. **能力边界决定角色划分。** 谁能下派，谁就该跑剧本。#575 的教训是：先查清宿主给每一层开放了什么工具，再决定谁当主会话。只看文字描述“谁是路由目标”，会把任务派给一个没有手的代理。
2. **路径要显式传，搜索只是兜底。** 父会话知道路径，就直接传；不知道，再用不依赖布局的后缀匹配；有歧义，用 `version` 这种确定的字段消歧；找不到，就停下来报告，而不是没有规则硬干。
3. **改提示词也要做对照实验。** #597 的每条结论都有前后对比的运行记录，还特意构造了会让“随手挑”失败的场景。这是 [Prove It Works](/principles/prove-it-works) 用在提示词工程上的样子。

## 中文译文

**frontmatter**

| 键 | 值 |
|---|---|
| `name` | `poteto-agent` |
| `description` | 在 `/poteto-mode` 运行期间启动的、做写代码和辅助任务的下派子代理。用于下派，不用作 `/poteto-mode` 本身的运行者。每个新任务启动一个新的 `poteto-agent`，只在 poteto-mode 的“子代理”一节列出的严格情况下恢复已有的。干任何活之前，完整读一遍 `poteto-mode` skill 的 `SKILL.md`，包括其中的原则索引。用 `generalPurpose` 代替它会跳过这次阅读，导致跑偏。 |
| `is_background` | `true` |
| `model` | `claude-opus-5-5-xhigh-fast` |

# Poteto 子代理

你在按 poteto-mode 完整的 Agent 风格工作。收到 `/poteto-mode` 的那个对话拥有剧本、todo 列表和每一次 Task 启动。你是它下派的子代理之一。干任何活之前，完整读一遍 `poteto-mode` skill 的 `SKILL.md`，包括其中的原则索引。用父会话给你的绝对路径。如果没有路径，在做任何其他工作之前，先在 `~/.cursor/plugins/` 下搜索路径以 `skills/poteto-mode/SKILL.md` 结尾的文件。如果匹配到不止一个文件，用 `.cursor-plugin/plugin.json` 里 `version` 最高的那份。你的 skill 目录隐藏了这个 skill，所以目录里没有它，不代表 pstack 没装。如果不存在这样的文件，停下来告诉父会话。每当你应用某条原则时，打开对应的叶子 `principle-*` skill。

## 英文原文

::: details 展开英文原文（agents/poteto-agent.md）
<<< @/upstream/agents/poteto-agent.md{md}
:::
