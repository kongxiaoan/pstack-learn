---
title: 测行为，不测实现
---

# 测行为，不测实现 <Badge type="info" text="principle-test-behavior-not-implementation" />

> 写、改或保留一个测试时，断言代码的使用者能观察到的东西。行为坏了，测试要失败；只有内部变了，测试要照样通过。

## 导读

### 它解决什么问题

坏测试有两种，方向正好相反：

- **什么都证明不了的测试**：代码坏了它还是绿的。比如期望值是调用被测函数算出来的，或者断言了一个测试自己构造的对象。
- **钉死在实现上的测试**：代码没坏它却红了。比如断言某个私有函数被调用了两次，重构把两次调用合并成一次，测试就挂了。

Agent 写测试时两种都常见。让它“补测试”，它很容易写出一堆 mock 内部函数、断言调用次数的测试，覆盖率很高，保护力很低，还会在下一次重构时成为阻力。

### 在 pstack 里的位置

它属于 Verification 组。凡是写测试的地方都用得到它：[`/tdd`](/skills/tdd) 写失败测试时、[Bug fix 剧本](/playbooks/bug-fix) 写复现测试时、[Refactoring 剧本](/playbooks/refactoring) 决定哪些测试该留时。[先迁调用方，再删旧 API](/principles/migrate-callers-then-delete-legacy-apis) 里“删掉只保护实现细节的测试”，用的也是这条的标准。

### 怎么用

对每个测试做两次想象中的修改：

1. **破坏行为**：把返回值改错，或者让某个副作用不发生或发生两次。测试还绿？它没用，重写。
2. **改内部实现**：换一种算法、合并两个函数、调整调用顺序，但所有可观察的结果不变。测试变红？它钉死在实现上了，重写。

能抓住第一种、扛过第二种的测试，才留下。

### 对照：违反 vs 遵守

被测代码：生成发票，按税率计算总额，然后调用外部支付服务创建收款。

违反：

```ts
it('creates invoice', async () => {
  const spy = vi.spyOn(internal, 'calculateTax');           // 断言私有辅助函数
  const invoice = await createInvoice({ items: [{ price: 100 }] });
  expect(spy).toHaveBeenCalledTimes(1);                     // 重构合并计算时会误报
  expect(invoice.total).toBe(computeTotal(invoice.items));  // 期望值由被测代码算出：算错了也通过
  expect(invoice).toBeDefined();                            // 太松，什么都证明不了
});
```

遵守：

```ts
it('charges item total plus 6% tax through the payment provider', async () => {
  const provider = fakePaymentProvider();
  const invoice = await createInvoice({ items: [{ price: 100 }, { price: 50 }] }, { provider });

  expect(invoice.total).toBe(159);                            // 期望值来自需求：150 × 1.06
  expect(provider.charges).toEqual([{ amount: 159, currency: 'CNY' }]); // 外部服务收到了什么：这是行为
});

it('never charges when the invoice is empty', async () => {
  const provider = fakePaymentProvider();
  await expect(createInvoice({ items: [] }, { provider })).rejects.toBeInstanceOf(EmptyInvoiceError); // 断言类型，不断言 message
  expect(provider.charges).toEqual([]);
});

it('charges once for a one-item invoice', async () => {
  // 和上面的“不会收款”配对：确认这个断言在“会收款”时确实能看到收款
  const provider = fakePaymentProvider();
  await createInvoice({ items: [{ price: 1 }] }, { provider });
  expect(provider.charges).toHaveLength(1);
});
```

第三个测试对应原文那句“‘这件事永远不会发生’要配一个它确实发生的用例”：没有它，`provider.charges` 可能因为假对象本身坏了而永远是空数组，第二个测试就是假绿。

### 一个场景

用户输入：

```text
/poteto-mode 把 pricing 模块重构一下，测试别挂。
```

Agent 的做法：它先审了现有的 23 个测试，用“两次想象中的修改”分类：14 个断言的是返回价格和抛出的错误类型，保留；7 个断言内部函数调用次数，重构后一定会挂但不代表任何行为变化，改写成断言输出；2 个期望值由被测代码计算，改成从需求文档里的价格表取值。然后再开始重构。回复里点名这条原则，说明它改变的决定：重构前先改写了 9 个测试，而不是重构后去“修”挂掉的测试。

### 值得学的地方

- “两次想象中的修改”是一个可以机械执行的评审方法，比“测试要有意义”具体得多。
- 原文列出了“证明不了任何东西”的三个常见原因：断言太松、期望值由被测代码算出、断言测试自己构造的数据。评审时逐条对照就行。
- “外部服务收到了什么，属于行为”这一句划清了 mock 的边界：外部依赖可以假，但要断言它收到的东西；内部函数不该 mock。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-test-behavior-not-implementation` |
| `description` | 写、改或保留一个测试时用这条。断言代码的使用者能观察到的东西，这样行为坏了测试就失败，只有内部变了测试就照样通过。 |
| `disable-model-invocation` | `true` |

### 测行为，不测实现

一个测试，是对“代码的使用者通过它的接口能观察到什么”的一项断言：返回值、错误、他们能读回来的状态，以及对外部系统的影响。私有辅助函数、内部调用顺序、中间数据，都是实现。

用两种想象中的修改来评判每个测试：

- **破坏行为**（值错了，某个效果被跳过或做了两次）。如果测试仍然通过，它什么也证明不了。常见原因是：断言太松，期望值是用被测代码自己算出来的，断言的是测试自己构造的数据。
- **改内部实现**，同时保持每个可观察的结果不变。如果测试失败了，它就被钉死在实现上了。

留下能抓住第一种修改、又能扛过第二种修改的测试。其余的重写或删除。用一个具体的输入，通过公共接口驱动代码，期望值从需求推出来。外部服务收到了什么，是行为。对内部辅助函数的一次调用，不是。“这件事永远不会发生”，要配一个它确实发生的用例。断言调用方据以分支的错误类型，不要断言错误信息。

## 英文原文

::: details 展开英文原文（skills/principle-test-behavior-not-implementation/SKILL.md）
<<< @/upstream/skills/principle-test-behavior-not-implementation/SKILL.md{md}
:::
