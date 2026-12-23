---
title: 边界纪律
---

# 边界纪律 <Badge type="info" text="principle-boundary-discipline" />

> 校验、收窄类型、处理错误，都放在数据进出系统的边界上。边界以内信任类型，业务逻辑写成不依赖框架的纯函数。接校验、错误处理或框架适配层时用它。

## 导读

### 它解决什么问题

不讲边界的代码有两种典型症状。一种是到处都在防御：同一个 `userId` 在 controller 里判空，在 service 里判空，在 repository 里又判空一次，读的人根本不知道哪一层才是真正的保证。另一种是框架渗进了业务逻辑：计算价格的函数要传一个 `express.Request` 进去，想写个单元测试就得先 mock 一整个 HTTP 请求。

Agent 写代码时尤其爱“多加一个检查保险一点”。每个检查单看都无害，加在一起就是噪声，还会掩盖真正的不变量在哪里。

### 在 pstack 里的位置

它属于 Architecture 组。和它关系最近的是 [类型系统纪律](/principles/type-system-discipline)：后者讲“在边界上把外部数据解析成有类型的模型”，这条讲“解析完以后，里面就别再怀疑了”。[`typescript-best-practices`](/skills/typescript-best-practices) skill 的“边界校验”一行直接引用了这条原则。

### 怎么用

对每一处校验或错误处理，问原文给的两个问题：

1. 这份数据此刻在跨边界吗？不在，这个校验就是多余的，删掉。
2. 这段逻辑能不能写成一个纯函数，让外壳只负责调用？能，就抽出来。

### 对照：违反 vs 遵守

违反：校验散在各层，业务逻辑依赖框架类型。

```ts
// handler.ts
app.post('/orders', async (req, res) => {
  if (!req.body.items) return res.status(400).end();
  const total = await priceOrder(req); // 把整个 Request 传进去
  res.json({ total });
});

// pricing.ts
export async function priceOrder(req: express.Request) {
  if (!req.body || !Array.isArray(req.body.items)) throw new Error('bad'); // 第二次校验
  let total = 0;
  for (const item of req.body.items) {
    if (item?.price == null) continue; // 第三次，还悄悄吞掉了坏数据
    total += item.price * (item.qty ?? 1);
  }
  return total;
}
```

遵守：边界上解析一次，内部是纯函数。

```ts
// boundary.ts：唯一一处校验
const OrderInput = z.object({
  items: z.array(z.object({ price: z.number().nonnegative(), qty: z.number().int().positive() })),
});
type OrderInput = z.infer<typeof OrderInput>;

app.post('/orders', (req, res) => {
  const parsed = OrderInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error.flatten());
  res.json({ total: priceOrder(parsed.data) });
});

// pricing.ts：纯函数，不认识 express，也不再校验
export function priceOrder(order: OrderInput): number {
  return order.items.reduce((sum, i) => sum + i.price * i.qty, 0);
}
```

`priceOrder` 现在可以直接传一个对象字面量来测试，外壳只剩三行。

### 一个场景

用户输入：

```text
/poteto-mode 给 CLI 加一个 --since 参数，接受 2026-01-01 这种日期。
```

Agent 的做法：它在 CLI 解析参数的地方把字符串解析成 `Date`，格式不对就打印用法并退出。往下传给查询逻辑的已经是 `Date`，查询函数里不再写 `if (!(since instanceof Date))`。回复里点名“边界纪律”，说明它改变的决定：没在查询层加第二道日期校验。

### 值得学的地方

- 两个检验问题都能直接回答“是”或“否”，比“适度防御”这种说法好执行得多。
- “传输层和框架的类型不要出现在对外接口上”这一句，顺手解决了可测试性问题。
- 它把“信任内部类型”说成一条纪律，而不是一种冒险。前提是边界真的做到位了。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-boundary-discipline` |
| `description` | 接校验、错误处理或框架适配层时用这条。把防御集中在系统边界（CLI、配置、网络、外部 API）；内部信任类型，业务逻辑放在纯函数里。 |
| `disable-model-invocation` | `true` |

### 边界纪律

在数据跨过系统边界的地方（CLI 参数、配置文件、外部 API、网络）做校验、收窄类型、处理错误。边界以内，信任类型：不重复校验，不写多余的空值检查（nil check）。在边界上把原始数据解析成领域类型，传输层和框架的类型不要出现在对外接口上。业务逻辑放在纯函数里，不依赖任何框架。调用它们的外壳要薄。

两个检验。这份数据此刻在跨边界吗？不在，校验就是多余的。这段能不能写成一个纯函数，让外壳直接调用？能，就把它抽出来。

## 英文原文

::: details 展开英文原文（skills/principle-boundary-discipline/SKILL.md）
<<< @/upstream/skills/principle-boundary-discipline/SKILL.md{md}
:::
