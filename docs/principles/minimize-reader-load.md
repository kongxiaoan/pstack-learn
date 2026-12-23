---
title: 减轻读者负担
---

# 减轻读者负担 <Badge type="info" text="principle-minimize-reader-load" />

> 审查或塑造难以追踪的代码时用。数一数从问题到答案隔了几层，读者脑子里要装多少隐藏状态；把只有一个调用方的包装层压平，缩小可变状态的范围。

## 导读

### 它解决什么问题

“这段代码好不好读”通常是一句主观评价，评审时容易吵成口味之争。这条原则把它拆成了两个可以数的东西：

- **层数**：从“X 是什么”这个问题出发，要跳几个函数、几个文件才能找到答案。
- **状态**：读这段代码时，脑子里要同时记住多少个可能被别处修改的变量。

Agent 很容易把这两个数字都推高。它喜欢加一层“以后可能有用”的适配器，也喜欢在类里加一个字段来缓存某个可以随时算出来的值。

### 在 pstack 里的位置

它属于 Core 组。[Refactoring 剧本](/playbooks/refactoring) 第 7 步用它判断一次重构值不值得保留：成功的衡量标准是读者负担降低了，如果 diff 没有在任何地方减轻读者负担，就回退。benny 自动化在写最终分诊结论时也用它。它和 [懒惰协议](/principles/laziness-protocol) 常常一起出现：一个管改动的大小，一个管改完之后好不好读。

### 怎么用

用原文最后的 30 秒检验：挑一个变量 X，问“X 从哪来？”和“什么能改变 X？”。答不上来，就从两个方向下手：

- 砍层：内联只有一个调用方的包装函数、只有一种实现的适配器、纯转发的方法。
- 砍状态：能返回就别修改，能用局部变量就别用字段，能推导就别同步。

### 对照：违反 vs 遵守

违反：层层转发，外加一个需要手动同步的字段。

```ts
class CartController {
  constructor(private service: CartService) {}
  total(cartId: string) { return this.service.getTotal(cartId); }        // 转发
}
class CartService {
  constructor(private repo: CartRepositoryAdapter) {}
  getTotal(cartId: string) { return this.repo.fetchTotal(cartId); }      // 转发
}
class CartRepositoryAdapter {                                            // 只有这一个实现
  constructor(private repo: CartRepository) {}
  fetchTotal(cartId: string) { return this.repo.load(cartId).total; }    // 转发
}
class Cart {
  items: Item[] = [];
  total = 0;                                         // 隐藏状态：必须和 items 保持同步
  add(item: Item) { this.items.push(item); this.total += item.price; }
  remove(id: string) { this.items = this.items.filter((i) => i.id !== id); } // 忘了更新 total
}
```

问“`total` 从哪来”，要跳四层；问“什么能改变 `total`”，要找遍所有修改 `items` 的地方，结果还发现 `remove` 漏了。

遵守：

```ts
type Cart = { readonly items: readonly Item[] };

const cartTotal = (cart: Cart) => cart.items.reduce((sum, i) => sum + i.price, 0); // 推导，不同步

app.get('/carts/:id/total', async (req, res) => {
  const cart = await loadCart(parseCartId(req.params.id));
  res.json({ total: cartTotal(cart) });
});
```

“`total` 从哪来”只有一个答案，“什么能改变它”也只有一个答案：`items`。

### 一个场景

用户输入：

```text
/poteto-mode review 一下 src/sync/ 这个目录，大家都说看不懂。
```

Agent 的做法：它给出的不是“建议提高可读性”，而是两组数字：从 `syncNow()` 到真正发请求要跳 6 层，其中 4 层只有一个调用方；`SyncManager` 有 9 个可变字段，其中 3 个可以从其他字段推导。然后它给出具体的内联和删除清单。回复里点名“减轻读者负担”，说明它改变的决定：把“看不懂”量化成层数和状态数，并据此排出改动顺序。

### 值得学的地方

- 把“可读性”拆成两个独立维度，各自可数。这让评审意见从口味变成了事实。
- 状态范围的排序很实用：返回值 > 修改，局部变量 > 字段 > 模块状态 > 全局变量。拿不准时按这个顺序往小了选。
- “不变量在边界上声明一次”和 [边界纪律](/principles/boundary-discipline) 是同一个思路：检查集中，内部信任。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-minimize-reader-load` |
| `description` | 审查或塑造难以追踪的代码时用这条。数一数从问题到答案隔了几层，以及读者脑子里要装多少隐藏状态；把只有一个调用方的包装层压平，缩小可变状态的范围。 |
| `disable-model-invocation` | `true` |

### 减轻读者负担

读者负担，是读者为了看懂代码要做的功。它有两个相互独立的维度：从问题到答案要追几层，以及脑子里要装多少隐藏的或可变的状态。两个都要守住。

- 压平只做转发的层：只有一个调用方的包装函数，没有第二种实现的适配器，透传方法。把它们内联掉。
- 缩小状态的范围：返回值优于修改，局部变量优于字段，字段优于模块级状态，模块级状态优于全局变量。能推导就推导，不要同步。
- 不变量在边界上声明一次，不要在每个使用方那里都写一遍。

检验：一个新读者能不能在 30 秒内回答“X 从哪来？”和“什么能改变 X？”。不能，就砍层，或者砍状态。

## 英文原文

::: details 展开英文原文（skills/principle-minimize-reader-load/SKILL.md）
<<< @/upstream/skills/principle-minimize-reader-load/SKILL.md{md}
:::
