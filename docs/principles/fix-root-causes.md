---
title: 修根因
---

# 修根因 <Badge type="info" text="principle-fix-root-causes" />

> 调试时用。把每个症状追回到系统第一次出错的地方，在那里修。只有当防御处理的状态本身合法时，加防御才算修复。

## 导读

### 它解决什么问题

线上报 `TypeError: Cannot read properties of undefined (reading 'name')`，最快的“修复”是加一个 `?.`。报错消失了，测试也绿了。但 `profile` 为什么会是 `undefined`？如果它本来就不该是，那么这个 `?.` 只是把一个数据一致性 bug 藏了起来，它会在别的地方以更难查的形式再冒出来。

Agent 很擅长这种“让报错消失”的修复，因为它直接满足了任务描述。这条原则给了一个判断标准：触发症状的状态合法吗？合法才在原地处理，不合法就要去找是谁产生了它。

### 在 pstack 里的位置

它属于 Verification 组，是 [Bug fix 剧本](/playbooks/bug-fix) 背后的核心原则：剧本要求先复现，回复里要写清根因。[`no-comments`](/skills/no-comments) 在处理代码里的绕路注释时，也引用这条，要求实现最小的根因修复、删掉被点名的绕路办法。benny 自动化的复现与修复流程同样依赖它。它和 [质疑前提](/principles/attack-the-premise) 互补：当修复一再失败时，可能是追根因的方向本身错了。

### 怎么用

1. 先复现。没有复现，就没法确认修复有效。
2. 一直问“为什么”，直到答案是代码里一个错误的决定。卡住了就加埋点，读实际状态，不要靠猜。
3. 判断状态是否合法。合法：在代码出错的地方处理。不合法：去找产生它的地方。
4. 找出所有同样的故障，一起修。
5. 如果关键事实是深挖才找到的，提议一个廉价、常开的信号，比如一条断言、一个指标、一行结构化日志。

### 对照：违反 vs 遵守

症状：订单详情页偶发崩溃，`order.customer.profile` 是 `undefined`。

违反：在出错的地方加防御。

```ts
function renderOrder(order: Order) {
  const name = order.customer.profile?.name ?? ''; // 报错没了，页面显示空名字
  return `<h1>${name}</h1>`;
}
```

遵守：先问“没有 profile 的 customer 合法吗？”按领域规则，每个 customer 都必须有 profile，所以这是不合法状态。往回追，发现注册流程分两步写库：

```ts
// 根因：两次写入不在一个事务里，第二步失败时留下了没有 profile 的 customer
async function signUp(input: SignUpInput) {
  const customer = await db.customer.create({ data: { email: input.email } });
  await db.profile.create({ data: { customerId: customer.id, name: input.name } }); // 可能失败
}

// 修复：一次性创建，要么都成功，要么都失败
async function signUp(input: SignUpInput) {
  return db.customer.create({
    data: { email: input.email, profile: { create: { name: input.name } } },
  });
}
```

再按“修模式，不修个例”搜一遍：还有两处“先建主记录，再建从记录”的写法，一起改掉。最后补一个廉价信号：每天跑一条查询，统计没有 profile 的 customer 数量，大于 0 就报警。已有的坏数据单独写一个修复脚本处理。

### 一个场景

用户输入：

```text
/poteto-mode 支付回调偶尔报 duplicate key，加个 try/catch 吧。
```

Agent 的做法：它没有直接加 `try/catch`，而是先复现：同一个回调被支付网关重发两次时必现。它判断“同一回调到达两次”是合法状态（网关文档明确会重发），所以应该在处理回调的地方按回调 ID 做幂等处理，而不是吞掉 duplicate key 错误。回复里点名“修根因”，说明它改变的决定：没有用 `try/catch` 吞错误，改成按回调 ID 去重。

### 值得学的地方

- “这个状态合法吗”这个问题，一下子把“加防御”分成了两类：正确的处理和藏 bug。
- 原文直接点名了藏 bug 的五种常见手法：防御、重试、吞掉的错误、截断的值、丢弃的状态。评审时可以按图索骥。
- 最后一条很少见：修完之后，还要为下一次排查省时间。这是从“修 bug”到“改进系统”的一步。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-fix-root-causes` |
| `description` | 调试时用这条。把每个症状追回到系统第一次出错的地方，在那里修。只有当防御处理的状态本身合法时，加防御才算修复。 |
| `disable-model-invocation` | `true` |

### 修根因

修故障本身，不修它冒出来的地方。根因是系统第一次做了不该做的事、或者没有处理好本该处理的状态的地方。

- 先复现。一直问“为什么”，直到答案是代码里一个错误的决定。卡住了，就加埋点（instrument），读实际的状态。
- 问一句：触发症状的这个状态合法吗？合法，就在代码出错的地方处理它。如果它根本不该存在，在那里加检查只会把 bug 藏起来，所以要找到是什么产生了它。防御、重试、吞掉的错误、被截断（clamp）的值、被丢弃的状态，是藏 bug 的常见手法。
- 修模式，不修个例。找出所有有同样故障的地方。
- 如果关键事实是深挖才找到的，就提议一个廉价、常开的信号，让人第一眼就能看到它。

## 英文原文

::: details 展开英文原文（skills/principle-fix-root-causes/SKILL.md）
<<< @/upstream/skills/principle-fix-root-causes/SKILL.md{md}
:::
