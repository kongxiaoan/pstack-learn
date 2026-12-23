---
title: 守住上下文窗口
---

# 守住上下文窗口 <Badge type="info" text="principle-guard-the-context-window" />

> 上下文快满的时候（大段输出、长文件、反复读取、规划并行铺开），把大块内容交给子代理去读，主线程只留摘要。

## 导读

### 它解决什么问题

上下文窗口是 Agent 最稀缺的资源。一次 `cat` 50MB 的日志、一次把整个目录的文件读一遍，都会把窗口塞满。塞满之后会发生三件事：推理质量下降（模型要在大量无关内容里找信号），宿主开始压缩历史（早先的关键决定可能被压没了），最后任务直接停下。

这条原则把主线程（也就是 [`poteto-mode`](/entry/poteto-mode) 里跑剧本的主会话）当成指挥部，而不是仓库。原始数据交给子代理处理，指挥部只收结论。

### 在 pstack 里的位置

它属于 Delegation 组，是被剧本引用最多的原则之一。[Trace forensics](/playbooks/trace-forensics) 和 [Runtime forensics](/playbooks/runtime-forensics) 剧本要求在子代理里解析大的 trace 或堆快照，主线程只留下缩减后的发现；[Session pickup](/playbooks/session-pickup)、[Worktree cleanup](/playbooks/worktree-cleanup)、[Hillclimb](/playbooks/hillclimb) 剧本也都引用它。benny 自动化在做分析时同样用它。

### 一点说明：叶子文件很短

叶子 `SKILL.md` 正文只有“为什么”和一条做法：给阶段定规模、给范围设上限。最核心的那句“把大块内容交给子代理，主线程只留摘要”，在 frontmatter 的 `description` 和 `poteto-mode` 的索引里。读这条原则时，要把三处合起来看。

### 对照：违反 vs 遵守

场景：排查过去 24 小时的错误日志（一个 80MB 的文件）。

违反：主会话直接读。

```bash
cat logs/app-2026-12-22.log            # 80MB 涌进上下文
grep -n "ERROR" logs/app-2026-12-22.log # 又是 12 万行
```

遵守：主会话只发一份很窄的任务说明，让子代理去读，只带回结论。

```text
子代理任务说明：
目标：找出昨天错误率上升的原因。
读：logs/app-2026-12-22.log（只读，不要改任何文件）。
返回：不超过 20 行。按出现次数列出前 5 种错误签名（去掉 ID 和时间戳后的模板），
每种给出次数、首次出现时间、一条原始样例。不要粘贴其他原始日志。
```

主会话拿到的是一张 5 行的表，后面的推理都在这张表上做。

“给阶段定规模”在实际中可以是这样：一个迁移任务涉及 200 个文件，拆成每阶段最多 20 个文件，每阶段给子代理设定轮次预算，主会话只记录每阶段的通过与否和遗留问题。

### 一个场景

用户输入：

```text
/poteto-mode 这个 monorepo 里有 40 个包，帮我找出哪些还在用已经废弃的 request 库。
```

Agent 的做法：它没有在主会话里逐个打开 40 个 `package.json` 和源码，而是先用一条 `rg -l "from 'request'"` 拿到文件列表（输出很小），再把需要细看调用方式的包分给几个子代理，每个子代理返回“包名、调用点数量、是否只在测试里用”。回复里点名“守住上下文窗口”，说明它改变的决定：大块阅读交给子代理，主会话只汇总一张表。

### 值得学的地方

- 它把“上下文”当成需要预算的资源，和时间、钱一样要计划，而不是用完了再说。
- “把机制本身的开销也算进去”很容易被忽略：开一个子代理、写任务说明、读它的报告，都要占主线程的上下文。
- 实操上最有用的一招是在任务说明里限定返回的格式和长度。子代理带回来的东西越窄，主线程越干净。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-guard-the-context-window` |
| `description` | 上下文快满的时候用这条：大段输出、长文件、反复读取、规划并行铺开。把大块内容交给子代理；主线程里只留摘要，不留原始数据。 |
| `disable-model-invocation` | `true` |

### 守住上下文窗口

**为什么：** 上下文溢出会降低推理质量，产生压缩失真（compression artifacts），让进度停下来。

**做法：**

- **给阶段定规模，给范围设上限。** 限制每个阶段的文件数，设定轮次预算，把机制本身的开销也算进去。

## 英文原文

::: details 展开英文原文（skills/principle-guard-the-context-window/SKILL.md）
<<< @/upstream/skills/principle-guard-the-context-window/SKILL.md{md}
:::
