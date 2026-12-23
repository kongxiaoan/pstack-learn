---
title: 地基思维
---

# 地基思维 <Badge type="info" text="principle-foundational-thinking" />

> 写逻辑之前，先把数据形状定对：核心类型、数据结构、谁和谁共享状态、脚手架和功能谁先谁后。数据结构选对了，下游代码就顺理成章。

## 导读

### 它解决什么问题

很多“代码越写越乱”的项目，问题不在逻辑，而在一开始选错了数据结构。消息列表存成数组，后面每个按 ID 查找的地方都要 `find`，每个更新的地方都要 `map` 一遍；状态放在两个地方，后面每个功能都要操心同步。这些成本是复利的：数据结构错一次，下游每段代码都要付一次。

Agent 的默认工作方式是“先让功能跑起来”，所以很容易跳过这一步。这条原则要求在写第一行逻辑之前，先停下来想清楚数据的形状。

### 在 pstack 里的位置

它属于 Core 组。`poteto-mode` 的触发规则里有一条“写代码 → 先说出数据形状”，背后就是这条原则。[Refactoring 剧本](/playbooks/refactoring) 第 3 步“说出目标形状”引用它；[`figure-it-out`](/skills/figure-it-out) 在拆分长任务时，要求脚手架和验证先于功能。[体验优先](/principles/experience-first) 原文明确了两者分工：这条管顺序，那条管目标。原文第二段关于并发共享的问题，在 [先拆开，再串行化共享状态](/principles/separate-before-serializing-shared-state) 里展开得更细。

### 怎么用

1. 定义核心类型。
2. 列出每一种访问模式：按什么查、按什么排序、多久改一次。
3. 选和主要访问路径匹配的结构。
4. 共享状态之前，问“另一个参与者同时改它会怎样”。答案不是“什么也不会发生”，就隔离。
5. 先做对后面每个阶段都有用的东西：删死代码、CI、测试、共享类型。然后才是功能。

### 对照：违反 vs 遵守

场景：聊天应用的消息存储。访问模式：按 ID 更新（编辑、撤回、已读），按时间顺序渲染。

违反：先写功能，数据结构随手选了数组。

```ts
let messages: Message[] = [];

function editMessage(id: string, text: string) {
  messages = messages.map((m) => (m.id === id ? { ...m, text } : m)); // O(n)
}
function markRead(id: string) {
  const m = messages.find((m) => m.id === id); // 又一次 O(n)
  if (m) m.read = true;                         // 还顺手做了原地修改
}
// 后面每加一个“按 ID 操作”的功能，都要再写一次查找
```

遵守：先列出访问模式，再选结构。

```ts
type MessageId = string & { readonly __brand: 'MessageId' };

interface MessageStore {
  byId: Map<MessageId, Message>; // 按 ID 更新：O(1)
  order: MessageId[];            // 按时间渲染：只存 ID 的顺序
}

function update(store: MessageStore, id: MessageId, patch: Partial<Message>): MessageStore {
  const prev = store.byId.get(id);
  if (!prev) return store;
  return { ...store, byId: new Map(store.byId).set(id, { ...prev, ...patch }) };
}
// 编辑、撤回、已读都是同一个 update，不需要各写一遍查找
```

这就是原文说的“对结构做 DRY，不必每一行都 DRY”：结构选对了，重复自然消失。

### 一个场景

用户输入：

```text
/poteto-mode 新建一个任务调度服务，支持优先级和定时执行。
```

Agent 的做法：回复的第一段不是代码，而是数据形状：`Job` 的类型、就绪队列用最小堆（按优先级和时间）、所有任务按 ID 存在 Map 里、多个 worker 认领任务时只通过数据库的 `UPDATE ... WHERE status='ready'` 原子认领。然后它先提交 CI 配置和共享类型，再写调度逻辑。回复里点名“地基思维”，说明它改变的决定：先建了 CI 和类型，而不是先写调度循环。

### 值得学的地方

- “追踪每一种访问模式”是一条可执行的步骤，而不是“想清楚再写”这种空话。
- 它把并发问题放进了“地基”：共享状态是数据结构的一部分，不是事后加锁的问题。
- “在这之前先删掉死代码”这个细节，和 [先减后加](/principles/subtract-before-you-add) 形成了呼应。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-foundational-thinking` |
| `description` | 写逻辑之前用这条：选核心类型和数据结构，安排脚手架和功能的先后，问清并发的参与者共享什么。数据结构选对了，下游代码就顺理成章。 |
| `disable-model-invocation` | `true` |

### 地基思维

写逻辑之前，先把数据形状定对。尽早定义核心类型，追踪每一种访问模式，选和主要路径匹配的结构。对结构做 DRY，不必每一行都 DRY。

在参与者（actor）之间共享状态之前，问一句：如果另一个参与者同时修改它，会发生什么？答案不是“什么也不会发生”，就隔离。

脚手架先行。凡是对后面每个阶段都有帮助的东西（CI、测试、共享类型）都先做，在这之前先删掉死代码。提交要小，一次只做一件事。

## 英文原文

::: details 展开英文原文（skills/principle-foundational-thinking/SKILL.md）
<<< @/upstream/skills/principle-foundational-thinking/SKILL.md{md}
:::
