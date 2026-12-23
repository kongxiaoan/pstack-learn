---
title: 先拆开，再串行化共享状态
---

# 先拆开，再串行化共享状态 <Badge type="info" text="principle-separate-before-serializing-shared-state" />

> 多个并发的参与者可能写同一个文件、分支、key 或对象时，先消除共享。只有当“只能有一个共享的写入目标”确实是不变量时，才在结构上串行化访问。

## 导读

### 它解决什么问题

遇到并发写冲突，第一反应往往是“加把锁”。锁能解决冲突，但它带来了新问题：死锁、锁超时、持锁进程崩溃后的清理、性能瓶颈。更常见的情况是，这些参与者根本不需要写同一个东西，它们只是各自在报告互不相干的结果，被随手放进了同一个文件。

这在 Agent 工作流里非常普遍。[`/swarm`](/skills/swarm) 一次开十个 worker，[`/arena`](/skills/arena) 同时跑几个候选。如果它们都往同一个 `results.json` 或同一个 git 分支里写，冲突几乎是必然的。原文还特别点了一句：“只靠指令不是并发控制”。在任务说明里写“请不要同时写”，管不住并发。

### 在 pstack 里的位置

它属于 Architecture 组，在 pstack 自己的设计里随处可见：[`arena`](/skills/arena) 给每个候选一个独立的 worktree 或输出目录；[Feature 剧本](/playbooks/feature) 遇到共享可变状态时，默认拆分写入目标；[Visual parity 剧本](/playbooks/visual-parity) 每个组件一个 worktree、一个负责人；[`figure-it-out`](/skills/figure-it-out) 要求每个 worker 有自己的 worktree 或分支。指南 [原则一页](/guide/08-principles) 也拿它举例：两个并行尝试要写同一个分支时，说一句这条原则的名字就够了。

### 对照：违反 vs 遵守

场景：8 个 worker 并行检查 8 个包，各自汇报结果。

违反：大家往同一个文件里写，再加一把锁。

```ts
// 每个 worker 都执行：
await withFileLock('results/state.json.lock', async () => {
  const state = JSON.parse(await fs.readFile('results/state.json', 'utf8'));
  state[pkg] = { status, issues };                      // 每人只写自己的字段，但仍然是共享修改
  await fs.writeFile('results/state.json', JSON.stringify(state));
});
// 问题：锁文件残留、某个 worker 崩溃后其他人一直等、读-改-写之间仍可能丢更新
```

原文专门点名了这种情况：“两个 worker 往同一个 `state.json` 里各写各的字段，仍然是共享修改。”

遵守：每人一个文件，读的时候再合并。

```ts
// 每个 worker：只写自己的文件，不需要锁
await fs.writeFile(`results/${pkg}.json`, JSON.stringify({ status, issues }));

// 汇总方：在读的地方合并
const files = await fs.readdir('results');
const report = Object.fromEntries(
  await Promise.all(files.map(async (f) => [f.replace('.json', ''), JSON.parse(await fs.readFile(`results/${f}`, 'utf8'))])),
);
```

什么时候才真的需要串行化？比如多个进程要给同一个数据库序列分配递增的发票号，号码必须连续、唯一。这是真正的不变量，这时用数据库的序列或 compare-and-swap，而不是在提示词里写“请按顺序来”。

### 一个场景

用户输入：

```text
/poteto-mode 用 swarm 并行修这 6 个 lint 报错比较多的目录，最后合成一个 PR。
```

Agent 的做法：它给每个 worker 开一个独立的 worktree 和分支，各自修、各自提交；全部完成后，主会话按顺序把 6 个分支 cherry-pick 到一个集成分支上，冲突在这一步统一处理。它没有让 6 个 worker 在同一个工作区里改文件。回复里点名这条原则，说明它改变的决定：用 6 个 worktree 代替共享工作区加“不要动别人的目录”的指令。

### 值得学的地方

- 先问“是共享对象，还是独立事实”。大多数时候答案是后者，问题就消失了。
- “在读的地方合并”是一个很通用的模式：日志、指标、事件溯源都在用。
- “‘我们需要一把锁’本身就是坏味道”，这个判断很有用：说出这句话时，先停下来检查能不能拆开。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-separate-before-serializing-shared-state` |
| `description` | 并发的参与者可能写同一个文件、分支、key 或状态对象时，用这条。先消除共享；只有当“只有一个共享写入者”是真正的不变量时，才在结构上串行化。 |
| `disable-model-invocation` | `true` |

### 先拆开，再串行化共享状态

并发的参与者可能写同一个文件、分支、key 或对象时，先问：它们是需要一个共享对象，还是在各自发布互不相干的事实？默认给每个参与者它自己的文件、key、分支或状态目录，只在读取状态的地方合并。两个 worker 往同一个 `state.json` 里各写各的字段，仍然是共享修改。

只有当“一个共享的写入目标”是真正的不变量时，才在结构上串行化访问（lockfile、单一写入者、按顺序的阶段、compare-and-swap）。指令不是并发控制。“我们需要一把锁”本身就是一个坏味道，先查一查。

## 英文原文

::: details 展开英文原文（skills/principle-separate-before-serializing-shared-state/SKILL.md）
<<< @/upstream/skills/principle-separate-before-serializing-shared-state/SKILL.md{md}
:::
