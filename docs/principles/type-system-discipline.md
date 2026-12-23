---
title: 类型系统纪律
---

# 类型系统纪律 <Badge type="info" text="principle-type-system-discipline" />

> 设计类型、审查函数签名，或用任何静态类型语言写代码时，让编译器替你拒绝不可能的状态、混用的原始类型和没处理的变体。

## 导读

### 它解决什么问题

`transfer(fromAccountId: string, toAccountId: string, amount: number)` 这个签名，调用时把两个账户 ID 写反了，编译器一声不吭。`amount` 是元还是分？签名里也看不出来。从 API 拿回来的 JSON 直接 `as User`，字段少了一个，要到三层调用之后才报错。

这些都是类型系统本来能拦住、却因为类型写得太宽而放过的 bug。这条原则要求把类型收紧到“错的写法编译不过”。

### 在 pstack 里的位置

它属于 Architecture 组。原文最后一句把具体写法交给了 [`typescript-best-practices`](/skills/typescript-best-practices) skill，那份 skill 开头就说“先应用 type-system-discipline 原则”，然后给出品牌类型、穷尽检查、边界校验等具体写法。它和 [边界纪律](/principles/boundary-discipline) 分工明确：边界纪律讲在哪里校验，这条讲校验完得到什么类型；和 [为领域建模](/principles/model-the-domain) 共同追求“非法状态无法表示”。

### 对照：违反 vs 遵守

违反：

```ts
function transfer(from: string, to: string, amount: number) { /* ... */ }
transfer(order.toAccount, order.fromAccount, order.amountYuan); // 写反了，单位也不对，编译通过

const user = (await res.json()) as User; // 没解析，只是断言

// 手写一份和数据库 schema 平行的类型，schema 改了这里不会跟着变
interface UserRow { id: string; email: string; createdAt: string }
```

遵守：

```ts
// 1. 给有语义的原始类型打品牌，在创建时校验一次
type AccountId = string & { readonly __brand: 'AccountId' };
type Cents = number & { readonly __brand: 'Cents' };

function parseAccountId(raw: string): AccountId {
  if (!/^acc_[a-z0-9]{12}$/.test(raw)) throw new InvalidAccountId(raw);
  return raw as AccountId;
}

function transfer(from: AccountId, to: AccountId, amount: Cents) { /* ... */ }
transfer(order.toAccount, order.fromAccount, order.amountYuan); // 编译错误：number 不能赋给 Cents

// 2. 外部数据在边界上解析
const User = z.object({ id: z.string(), email: z.string().email() });
const user = User.parse(await res.json());

// 3. 从权威 schema 推导类型（以 Drizzle 为例）
type UserRow = typeof users.$inferSelect;

// 穷尽变体：新增一个状态时，这里会编译失败
function label(s: OrderStatus): string {
  switch (s) {
    case 'pending': return '待支付';
    case 'paid':    return '已支付';
    case 'shipped': return '已发货';
    default: { const _exhaustive: never = s; return _exhaustive; }
  }
}
```

注意 `as AccountId` 只出现在做过校验的解析函数里。这和 `typescript-best-practices` 里“品牌来自做过校验的类型守卫，绝不来自随手的 `as`”是一致的。

### 一个场景

用户输入：

```text
/poteto-mode review 一下这个 PR 的函数签名。
```

Agent 的做法：它指出 `scheduleJob(jobId: string, workerId: string, delayMs: number, timeoutMs: number)` 有两对同类型参数，任何一对写反都能编译通过，建议给 ID 打品牌、把两个时长合成一个 `{ delay: Duration; timeout: Duration }` 对象；还指出 `JobConfig` 是手写的，而仓库里已经有 `job.schema.json`，建议改成从 schema 生成。回复里点名“类型系统纪律”，说明它改变的决定：把评审意见从“参数有点多”具体化成两处可以由编译器拦住的错误。

### 值得学的地方

- 一句话目标“让编译器拒绝”，把类型设计的好坏变成了可检验的问题：写错的代码能不能编译通过？
- 原文列出了需要在边界上解析的外部数据清单：JSON、RPC 载荷、CLI 参数、配置、环境变量、数据库行。环境变量和数据库行最容易被忘记。
- “从权威 schema 推导，不手写平行的”避免了两份定义慢慢跑偏。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-type-system-discipline` |
| `description` | 设计类型、审查函数签名，或者用任何静态类型语言写代码时，用这条。让非法状态无法表示，给有语义的原始类型打品牌（brand），在边界上解析外部数据，穷尽所有变体，从权威 schema 推导类型。 |
| `disable-model-invocation` | `true` |

### 类型系统纪律

让编译器拒绝不可能的状态、错配的原始类型和没处理的变体。

- **给有语义的原始类型打品牌。** 两个参数是同一种原始类型、含义却不同时，给它们各自一个类型。在创建时校验一次。
- **外部数据在解析之前都是无类型的。** JSON、RPC 载荷、CLI 参数、配置、环境变量、数据库行，都要在边界上经过一个解析函数，由它返回有类型的模型。
- **从权威 schema 推导类型。** 某个形状归一个 schema 文件管时，就从它推导类型，不要手写一份平行的。

TypeScript 的写法，见 **typescript-best-practices** skill。

## 英文原文

::: details 展开英文原文（skills/principle-type-system-discipline/SKILL.md）
<<< @/upstream/skills/principle-type-system-discipline/SKILL.md{md}
:::
