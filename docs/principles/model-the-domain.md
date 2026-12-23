---
title: 为领域建模
---

# 为领域建模 <Badge type="info" text="principle-model-the-domain" />

> 写有状态的逻辑，或者代码分支很多、在多个文件里重复同一个形状假设时，把领域编码进一个数据结构，而不是散在一堆条件判断里。

## 导读

### 它解决什么问题

一个上传组件，最开始只有 `isUploading`。后来加了 `isDone`，再后来加了 `error`，然后是 `isRetrying`。四个布尔值有 16 种组合，合法的只有 4、5 种，但代码里什么组合都可能出现：`isUploading && isDone` 同时为真时，界面该显示什么？没人知道，因为没人设计过这种状态，它只是“不小心”能出现。

这就是原文说的信号：“出现了第二个必须和第一个保持同步的布尔值”，或者“一个功能让 if/else 链又多了一个分支”。看到这两个信号，就该停下来，把领域里真正存在的状态画出来，编码成一个结构。

### 在 pstack 里的位置

它属于 Architecture 组。[Feature 剧本](/playbooks/feature) 下派写代码的子代理时，要在任务说明里写明数据形状和它的组织结构（按这条原则）；[Refactoring 剧本](/playbooks/refactoring) 第 2 步是“说出代码缺少的那个结构”，并要求重塑必须删掉分支或非法状态，不能只是加一层间接。想深入状态机，可以看 [`statechart`](/skills/statechart) skill。它和 [类型系统纪律](/principles/type-system-discipline) 的“让非法状态无法表示”是同一件事的两面。

### 对照：违反 vs 遵守

违反：散落的布尔值，靠约定保持同步。

```ts
const [isUploading, setIsUploading] = useState(false);
const [isDone, setIsDone] = useState(false);
const [error, setError] = useState<string | null>(null);
const [progress, setProgress] = useState(0);

async function start(file: File) {
  setIsUploading(true); setError(null); setIsDone(false);     // 每次都要记得重置所有其他布尔值
  try { await upload(file, setProgress); setIsDone(true); }
  catch (e) { setError(String(e)); }
  finally { setIsUploading(false); }
}

// 渲染时：
if (isUploading && !error) { /* ... */ } else if (isDone && !error) { /* ... */ } else if (error) { /* ... */ }
```

遵守：可辨识联合（discriminated union）加一个 reducer，非法组合根本写不出来。

```ts
type UploadState =
  | { status: 'idle' }
  | { status: 'uploading'; progress: number }
  | { status: 'done'; url: string }
  | { status: 'failed'; error: string; retryable: boolean };

type UploadEvent =
  | { type: 'start' }
  | { type: 'progress'; progress: number }
  | { type: 'succeeded'; url: string }
  | { type: 'failed'; error: string; retryable: boolean };

function reduce(state: UploadState, event: UploadEvent): UploadState {
  switch (event.type) {
    case 'start':     return { status: 'uploading', progress: 0 };
    case 'progress':  return state.status === 'uploading' ? { ...state, progress: event.progress } : state;
    case 'succeeded': return { status: 'done', url: event.url };
    case 'failed':    return { status: 'failed', error: event.error, retryable: event.retryable };
  }
}
```

渲染时按 `state.status` 做一次 `switch`，每个分支拿到的数据都是确定的。

原文也提醒不要硬套。下面这种代码就该留着：

```ts
const label = count === 1 ? 'item' : 'items';
```

形状清楚、局部、不会再长，引入任何结构都只是多一层间接。

### 一个场景

用户输入：

```text
/poteto-mode 订单要加一个“部分退款”状态。
```

Agent 的做法：它发现订单状态散在 7 个文件里，用 `if (order.paid && !order.refunded && !order.shipped)` 这种组合判断，加一个新状态要改 7 处。它先把订单状态收成一个状态机（状态列表加允许的转换表），把 7 处判断改成查表，然后加“部分退款”只需要在表里加一行状态和两条转换。回复里点名“为领域建模”，说明它改变的决定：没有在 7 处 if 链上各加一个分支。

### 值得学的地方

- 原文给了一张“该用什么结构”的对照清单：散落的布尔值对应状态机，松散参数对应有类型的模型，跨文件的分支对应注册表或可辨识联合，零散修改对应 reducer。
- “不要硬套”一段同样重要：一个抽象没删掉分支或非法状态，只加了间接层，就该怀疑它。
- 两个“跳过了这条”的信号非常好认，适合写进评审清单。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-model-the-domain` |
| `description` | 写有状态的逻辑，或者代码分支很多、在多个文件里重复同一个形状假设时，用这条。 |
| `disable-model-invocation` | `true` |

### 为领域建模

把领域编码进一个数据结构，而不是散在一堆条件判断里。结构选对了，非法状态就表示不出来，分支也能删掉。

用状态机代替散落的布尔值或阶段检查，用有类型的模型代替松散的参数，用 map、注册表（registry）或可辨识联合（discriminated union）代替散在多个文件里的分支，用 reducer 代替零散的修改；访问模式需要时，用索引、队列或规范化的集合。

不要硬套。形状清楚、局部、不太会再长的时候，就留着朴素的代码。一个抽象只加了间接层，却没有删掉分支或非法状态，就要怀疑它。

跳过了这条的信号：一个功能让 if/else 链又多了一个分支，或者出现了第二个必须和第一个保持同步的布尔值。

## 英文原文

::: details 展开英文原文（skills/principle-model-the-domain/SKILL.md）
<<< @/upstream/skills/principle-model-the-domain/SKILL.md{md}
:::
