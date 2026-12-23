---
title: 从第一性原理重新设计
---

# 从第一性原理重新设计 <Badge type="info" text="principle-redesign-from-first-principles" />

> 把新需求整合进已有设计时，不要把它硬接上去。当它从第一天起就是基础假设那样，重新设计，再一步步交付。

## 导读

### 它解决什么问题

系统的复杂度大多来自“硬接”。第一版只支持人民币，金额是 `number`；后来要支持美元，加一个可选的 `currency?: string`；再后来要支持汇率，又加一个 `exchangeRate?`。每一步都是最小改动，但三步之后，每个处理金额的函数都要考虑“`currency` 没传时默认是什么”“`exchangeRate` 什么时候有值”。如果第一天就知道要支持多币种，没人会这样设计。

这条原则要求在整合新需求时，先问一句“如果从零写，会是什么样”，然后朝那个样子改。

### 在 pstack 里的位置

它属于 Core 组。[Refactoring 剧本](/playbooks/refactoring) 第 3 步要求说出“如果今天从零开始写，模块布局、类型和调用图应该是什么样”，引用的就是这条和 [地基思维](/principles/foundational-thinking)。[`arena`](/skills/arena) 把落选候选的好想法嫁接进基底时，要求按这条手工整合，让结果读起来像一开始就是这样设计的，而不是拼起来的。[`no-comments`](/skills/no-comments) 清理绕路代码时也引用它。

注意它和 [懒惰协议](/principles/laziness-protocol) 的关系：重新设计不等于大改。原文最后一条说“整体想清楚，再一步步交付”。目标是从零设计的样子，路径仍然是小步。

### 对照：违反 vs 遵守

违反：把多币种硬接到原来的设计上。

```ts
interface Order {
  amount: number;          // 原来的：默认人民币，单位元
  currency?: string;       // 新加的：没传时当 CNY
  exchangeRate?: number;   // 再加的：只有 currency 不是 CNY 时才有
}

function total(orders: Order[]) {
  return orders.reduce((s, o) => s + o.amount * (o.currency && o.currency !== 'CNY' ? o.exchangeRate ?? 1 : 1), 0);
}
```

遵守：如果多币种从第一天就是需求，金额本来就该是一个带币种的值。

```ts
type Currency = 'CNY' | 'USD' | 'EUR';
interface Money { readonly minor: bigint; readonly currency: Currency } // 以分为单位，避免浮点

interface Order { amount: Money }

function sum(values: Money[], target: Currency, rates: RateTable): Money {
  return values.reduce(
    (acc, m) => ({ currency: target, minor: acc.minor + convert(m, target, rates).minor }),
    { currency: target, minor: 0n },
  );
}
```

然后按原文的要求把改动传到每一处引用：类型、数据库 schema、API 文档、示例数据、设计文档里讲“为什么金额是 number”的那一节。交付时分几步：先引入 `Money` 并迁移内部计算，再迁移 API，最后迁移存储。

### 一个场景

用户输入：

```text
/poteto-mode 通知系统现在只发邮件，要加上短信和站内信。
```

Agent 的做法：它先读完通知相关的所有文件，发现“邮件”这个假设渗透在各处：模板字段叫 `emailSubject`，重试逻辑依赖 SMTP 错误码，用户偏好表只有一列 `email_opt_in`。它没有在每处加 `if (channel === 'sms')`，而是给出一个从零设计的样子：`Channel` 接口、按渠道注册的发送器、按渠道的偏好表。然后分三个 PR 交付。回复里点名“从第一性原理重新设计”，说明它改变的决定：没有在现有邮件代码里加渠道分支。

### 值得学的地方

- “如果带着这个需求从零写起，我们会造出什么？”是一个好用的提问模板，适合写进设计评审。
- “把改动传到每一处引用：类型、文档、示例、讲设计理由的章节”。最容易漏的是最后两样，漏了就会留下自相矛盾的文档。
- 原文把这件事和“保留选择余地”联系在一起：硬接一次，就少了一些以后的选择；重新设计，是在为以后留路。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-redesign-from-first-principles` |
| `description` | 把一个新需求整合进已有设计时，用这条。 |
| `disable-model-invocation` | `true` |

### 从第一性原理重新设计

整合一项改动时，不要把它硬接（bolt on）到现有设计上。要当这个需求从一开始就是基础假设那样，重新设计。

- 读完所有受影响的文件，弄懂当前的设计
- 问：“如果带着这个新需求从零开始写，我们会造出什么？”
- 把改动传到每一处引用：类型、文档、示例、讲设计理由的章节
- 整体想清楚重新设计，再一步步交付

这是在把改动整合进现有设计时，保留选择余地（option value）的方法。

## 英文原文

::: details 展开英文原文（skills/principle-redesign-from-first-principles/SKILL.md）
<<< @/upstream/skills/principle-redesign-from-first-principles/SKILL.md{md}
:::
