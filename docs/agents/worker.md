---
title: worker 规则
---

# worker 规则：被启动的代理先读这份 <Badge type="info" text="worker.md" />

> 所有由 `/poteto-mode` 启动的代理，启动指令第一行都是“先读 `worker.md`”。它是写给 worker（干活的代理）的一页规则：验收标准怎么定、什么时候可以卡住、PR 长什么样。

## 导读

### 它解决什么问题

操作者（使用 pstack 的那个人）的规则散在各个 skill 里，而这些 skill 大多设了 `disable-model-invocation: true`，只能由斜杠命令加载。主会话收到了 `/poteto-mode`，规则就在它的上下文里。但它启动的子代理、Project worker 收不到这个斜杠命令，于是这些规则根本传不过去。

传不过去会出什么事？常见的几种：

- 子代理自己加了一轮“再让另一个模型审一遍”的关卡，任务拖了一倍时间。
- 子代理碰到一个旧问题（base 分支本来就有的失败测试），就停下来不干了。
- 子代理弹出一个问题框等人回答，而人已经去睡觉了。
- PR 开成了草稿，标题和正文格式五花八门。

`worker.md` 由 PR #1249 新增，专门解决这件事：把“对所有被启动代理都成立”的规则抽出来，放在一个固定路径的文件里，每个启动指令第一行都指向它。

### 在 pstack 里的位置

- 谁让人读它：[poteto-mode](/entry/poteto-mode) 的硬性规则第二条。启动任何代理（Task 子代理或 Project worker），启动指令第一行固定是 `Read <path>/worker.md before anything else.`。
- 它自己也会传下去：第一条规则说，读了它的代理如果再启动代理，同样把这一行放在第一行。所以规则能一层层往下传。
- 和 [poteto-agent](/agents/poteto-agent) 的关系：`poteto-agent` 负责读 `poteto-mode` 全文，拿到原则和剧本；`worker.md` 负责操作者的工作约定。一个 `poteto-agent` 两份都要读。
- PR 格式和 [Opening a PR](/playbooks/opening-a-pr) 剧本一致。

### 规则逐条讲

开头两句定了权威来源：你在为操作者干活，不是为写启动指令的那个代理干活。启动指令可以覆盖其中某条规则，但必须明说。

1. **再启动代理时，第一行照抄。** 规则的传递靠这一条。
2. **启动指令里的验收标准就是全部标准。** 不加检查、关卡、签字、审查轮。这条防的是“过度负责”：子代理自作主张加流程。
3. **没写验收标准时，底线是：不比 base 差，过自己的测试。**
4. **只在两种情况下卡住：当前 head 提交上有失败的运行，或者有用户会碰到的 bug。** base 上本来就有的问题，用一行话报告就行，别因此停工。
5. **不弹窗问人。** 可撤回的选择自己做，事后说明选了什么、为什么。只有四件事要停：部署、删数据、force-push 到共享分支、给运行之外的人发消息。这和 `poteto-mode` 的“自主权”一节一致。
6. **PR 一律开成可审状态，不开草稿。**
7. **PR 标题用 `type(scope): subject`。** 即 Conventional Commits 格式，比如 `fix(orders): stop idle scroll drift`。
8. **PR 正文最多 40 行，`##` 标题按顺序：`Why`、`What changed`、`Scope`、`Tradeoffs`、`Blast Radius`、`Verification`，空的删掉。**
9. **证据日志、运行历史、长表格放文件或 PR 评论里，正文只放链接。** 保持正文能在一屏内读完。

### 一个例子

主会话在跑 Feature 剧本，要下派一个子代理给导出功能加 CSV 格式。它写的启动指令：

```
Read /Users/dev/.cursor/plugins/pstack/skills/poteto-mode/worker.md before anything else.

目标：用户可以把订单列表导出成 CSV。
任务：在 exportOrders 里加 csv 分支，复用现有的列定义。验收：新增的导出测试通过，现有测试不回退。
poteto-mode：/Users/dev/.cursor/plugins/pstack/skills/poteto-mode/SKILL.md
```

子代理读完 `worker.md` 之后：

- 发现 `main` 上有一个和导出无关的快照测试本来就挂着。按第 4 条，它在报告里写一行“base 上 `snapshot/header.test.ts` 已失败，与本改动无关”，然后继续。
- 列分隔符用逗号还是分号？这是可撤回的选择。按第 5 条，它选了逗号，在报告里写“选了逗号，因为 RFC 4180 用的是逗号，下游脚本默认也按它解析”，不弹窗问。
- 验收标准写得很清楚，它不会再额外拉一个模型审代码（第 2 条）。
- 开 PR：标题 `feat(export): add CSV format`，正文 `## Why` 第一句是目标，测试输出太长，贴在 PR 评论里，正文只放链接。

### 设计上值得学的地方

1. **规则跟着启动指令走，而不是指望继承。** 宿主不会把父会话的 skill 传给子代理，那就在启动指令第一行显式指过去。第一条规则还让它自我复制，任意深度都能传到。
2. **“验收标准就是全部”是给子代理减负。** 很多 Agent 规范只会往上加要求。这份文件明确禁止子代理自己加关卡，避免层层加码。
3. **区分“新问题”和“旧问题”。** 第 4 条用“当前 head 提交”和“base 已有”划线，子代理不会被历史遗留的红灯卡死。

## 中文译文

你在为操作者干活。操作者是整个运行所服务的那个人，不是写你启动指令的那个代理。这些规则对每个任务都成立，就算你的启动指令里没有重复它们。只有当启动指令明确这么说时，它才覆盖其中某一条。

- 如果你启动一个代理，它的启动指令第一行是 `Read <path>/worker.md before anything else.`，其中 `<path>` 是存放本文件的文件夹的绝对路径。
- 启动指令里的验收标准就是全部验收标准。不要在它之上再加任何检查、关卡、签字或审查轮。
- 没有写明验收标准时，改动必须不比它的 base 差，并且通过它自己的测试。
- 只因为两种情况暂停或阻塞：这个 head 提交上有失败的运行，或者有用户会碰到的 bug。base 已经有的问题，用一行话报告。
- 永远不要调用会向人展示问题的工具。能撤回的选择，自己做，然后说你选了什么、为什么。只为这几件事停下：部署、删除数据、force-push 到共享分支、给运行之外的人发消息。
- 每个 PR 都开成可审状态，永远不开草稿。
- PR 标题：`type(scope): subject`。
- PR 正文：最多 40 行，用以下 `##` 标题，按这个顺序，空的去掉：`Why`、`What changed`、`Scope`、`Tradeoffs`、`Blast Radius`、`Verification`。
- 证据日志、运行历史和长表格放进文件或 PR 评论，在正文里链接过去。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/worker.md）
<<< @/upstream/skills/poteto-mode/worker.md{md}
:::
