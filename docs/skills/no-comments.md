---
title: 清理注释
---

# 清理注释 <Badge type="info" text="no-comments" />

> 提交审查之前，把 diff 里的注释交给一个没写过它们的子代理 Comment Sicko 去审，再由主会话决定接受哪些结论、怎么从根上修。

## 导读

### 它解决什么问题

Agent 写代码爱加注释：逐行讲解的“叙述型”注释，`// 这里先这样，以后再改`，`// IMPORTANT: 不要删`，还有一大段解释某个绕路写法为什么存在的“辩护词”。这些注释有三个害处：

- 叙述型注释重复代码，代码一改就过时。
- 解释绕路写法的注释，等于承认代码本身不够清楚。该改的是代码，不是加说明。
- “不要删”这种约束写在注释里，没有任何东西会在有人删掉时报错。

让写注释的那个 Agent 自己审，它会替自己的注释辩护。所以要换一双眼睛。

### 在 pstack 里的位置

- [`poteto-mode`](/entry/poteto-mode) 的硬性规则：“Before review → **no-comments**”。
- 它派出 [Comment Sicko](/agents/comment-sicko)（`subagent_type: "comment-sicko"`），一个只读、只报告、极度讨厌注释的子代理。
- 有修复需要重新定形时，它调用一次 [`architect`](/skills/architect)。
- 判断可疑的“不要删”注释时，用 [`why`](/skills/why) 去追溯来历。
- 修复的意图参考 [修根因](/principles/fix-root-causes) 和 [从第一性原理重新设计](/principles/redesign-from-first-principles) 两条原则，但这两条不授权扩大范围。

分工值得记住：`/deslop`（来自 `cursor-team-kit` 插件）清代码里的糙活，[`/unslop`](/skills/unslop) 清文字里的，`/no-comments` 把注释交给一个没写过它们的审查者。

### 运作流程

1. 定范围：调用方给的文件或 diff；没给就用当前分支相对 `main` 的 diff，包括工作区未提交的改动。
2. 派 Comment Sicko。它删注释，把“我们自己代码里的反直觉行为”标成 `MUST KILL`，要求通过重命名、抽取、加类型或改架构消除。
3. 主会话审它的报告。越界的改动、改了业务代码的、删了受例外条款保护的注释、理由写错的，一律驳回。驳回一次可以重跑，第二次还不行就判整个 `/no-comments` 失败。
4. 简单的标记直接修。需要重新定形的，整组交给 `/architect` 出一份草图，然后自己实现最小的根因修复。
5. 声称约束的注释（“不要删”“不要改措辞”），提出把约束编码成类型、运行时检查、测试或 lint，等批准后编码再删注释。
6. 汇报：删了多少条，恢复了哪些，重跑了几次，修了什么，还剩什么没解决。

### 一个例子

操作者在一个支付服务的分支上输入：

```text
/no-comments the diff
```

Comment Sicko 返回：删掉 14 条注释；标记 2 个 `MUST KILL`：

- `retryCharge` 上方有一段 8 行的注释，解释为什么第二次重试要 sleep 300ms。这是我们自己代码的行为，不是外部约束。标记 `retryCharge`，要求把退避策略提成具名常量和类型。
- `// eslint-disable-next-line no-floating-promises` 压在 `emitReceipt()` 上。这条规则能抓真 bug，抑制被删，`emitReceipt` 被标 `MUST KILL`。

另有一条 `// DO NOT REMOVE: Stripe webhook 要求 2 秒内返回 200`。主会话用 `/why` 查到 Stripe 文档确有此规定，属于“外部服务强加、我们改不了的行为”，保留。

主会话接着修：把退避改成 `const RETRY_BACKOFF_MS = 300` 并删注释；给 `emitReceipt()` 补上 `await`。最后报告：删除 14 条，保留 1 条（附 Stripe 文档链接），修复 2 处，无未解决项。

### 值得学的地方

- **作者不审自己的作品。** 这是整个 skill 的出发点。换一个视角，比让同一个 Agent“再仔细检查一遍”有效得多。
- **“不要删”是约束，约束要可执行。** 注释里的约束没人执行。它把这类注释转成编码方案，批准了就编码，没批准就删掉并把约束报告为未解决，注释无论如何都不留。
- **对子代理的输出有明确的驳回条件和次数上限。** 驳回一次重跑，第二次就失败上报，不会无限循环。

## 中文译文

### frontmatter

| 键 | 原文 | 译文 |
|---|---|---|
| `name` | `no-comments` | `no-comments` |
| `description` | Spawn Comment Sicko, fix accepted findings, and offer encodings for claimed constraints. | 派出 Comment Sicko，修复被接受的发现，并为注释里声称的约束提出编码方案。 |
| `disable-model-invocation` | `true` | 模型不会自己加载它，只能被点名调用。 |

### No comments

派出 Comment Sicko。按被接受的发现行动。

尊重 Comment Sicko 的新鲜视角。

#### 范围

用调用方给的文件或 diff。否则用当前 diff 对比基准分支（默认 `main`），包括工作区。

#### 步骤

1. 调用 `Task`，设 `subagent_type: "comment-sicko"`。把范围传给它。按 **poteto-mode** skill 的 Subagents 一节，为每个子代理按任务挑推理档位。不要复述它的规则。
2. 检查它的报告和 diff。驳回这些情况：改了业务代码、超出范围、删了受例外条款保护的注释、`MUST KILL` 的理由写错、把有意保留的代码当成罪证来标记。针对我方代码里反直觉行为的重构标记（reshape flag）仍然要处理，不要把那些注释恢复回去。一条保留（keep）只有在证明它说的是我们改不了的东西时才能留下。检查范围内被漏掉的 lint 和 TypeScript 抑制注释。涉及正确性或安全的抑制，仍然是要处理的 `MUST KILL`。只有对上确切的例外条款、并有范围内的证据，才恢复被删的注释。对单薄的 `IMPORTANT` 或 `do not remove` 注释，在接受删除或保留之前，追溯它提到的符号，或对它跑 `/why`。删除存疑时，不恢复。保留被驳倒或仍然存疑时，删掉。被驳回的报告，回滚后重跑一次，并点明失败在哪。第二次再被驳回，就报告为未解决，并判 `/no-comments` 失败。
3. 被接受的简单标记直接修：删掉死路径，去掉一个参数，或改用真正的 API。如果任何一个修复需要重新定形，对整组被接受的标记及其周边代码跑一次 `/architect`。停在草图。architect 只管定形，实现归第 4 步。
4. 在范围内实现最小的根因修复。去掉每一个被点名的绕路写法。如果根因在范围外，合入范围内最小的修复，其余报告为未解决。**principle-fix-root-causes** 和 **principle-redesign-from-first-principles** 两个 skill 只指导意图。两者都不授权你扩大边界，也不授权修边界外的同类问题。绝不追加只治症状的防御代码。
5. 约束型注释会写 `do not remove`、`do not change wording` 或 `talk to X before changing`。说的是我们改不了的东西的，保留。其余的，提出范围内成本最低的类型、运行时检查、测试或 CI lint 方案。等操作者当场批准。无人值守和 eval 场景下，需要调用方事先批准。批准了就先编码再删注释。没批准就删注释，把这条约束报告为未解决，并给范围外的工作画个草图。
6. 报告：删除数量、恢复的注释、重跑次数、architect 草图、修复项、编码提议、已编码的约束、未被执行的约束，以及其他未解决的工作。

## 英文原文

::: details 展开英文原文（skills/no-comments/SKILL.md）
<<< @/upstream/skills/no-comments/SKILL.md{md}
:::
