---
title: 体验优先
---

# 体验优先 <Badge type="info" text="principle-experience-first" />

> 实现的方便和用户的体验冲突时，选体验。少做功能，做精。出现产品、UX 或功能范围上的取舍时用它。

## 导读

### 它解决什么问题

Agent 天然偏向“好实现的方案”。加一个配置项比想清楚默认值容易，加一个“高级设置”页比砍掉一个功能容易，抛出一个通用错误比写一条能指导用户下一步的错误信息容易。每一次都省了一点实现成本，代价是用户多了一点困惑。

这条原则把天平拨到另一边。它还专门扩大了“用户”的定义：调用你库的同事、下一个维护这段代码的工程师，都是用户。

### 在 pstack 里的位置

它属于 Core 组。原文最后一段专门说明了它和 [地基思维](/principles/foundational-thinking) 的分工：地基思维管工作的先后顺序，体验优先管最终的目标。两者不冲突：先把数据结构打好，是为了最后的体验。它也和 [穷尽设计空间](/principles/exhaust-the-design-space) 呼应，原文里“先做原型再定”那一条说的是同一件事。

### 对照：违反 vs 遵守

场景：给内部团队写一个 HTTP 客户端库。

违反：为了实现省事，把所有决定都推给调用方。

```ts
const client = createClient({
  baseUrl: 'https://api.example.internal',
  retry: true,
  retryCount: 3,
  retryDelayMs: 200,
  retryBackoff: 'exponential',
  retryOn: [502, 503, 504],
  timeoutMs: 10_000,
  parseJson: true,
  throwOnError: false,
});
const res = await client.get('/users/1');
if (!res.ok) throw new Error('request failed'); // 调用方不知道是哪个请求、为什么失败
```

遵守：默认值替调用方做好决定，错误信息告诉调用方下一步做什么。

```ts
const client = createClient({ baseUrl: 'https://api.example.internal' });
const user = await client.get('/users/1'); // 默认重试幂等请求、超时 10s、自动解析 JSON

// 失败时抛出的错误：
// HttpError: GET /users/1 returned 503 after 3 attempts (last at 12:04:31).
//   The service reported: "maintenance window". Retry after 12:30 or set { retry: false } to fail fast.
```

选项还在，只是不再要求每个人都填。错误信息从调用方的角度回答了“发生了什么、该怎么办”。

### 一个场景

用户输入：

```text
/poteto-mode 导出页要加 CSV、Excel、JSON、XML、Parquet 五种格式，顺便加个列选择器。
```

Agent 的做法：它先查了导出日志，发现 92% 的导出是 CSV，其余几乎都是 Excel。它的回复建议先做 CSV 和 Excel 两种，把列选择器做好（记住上次的选择、支持拖拽排序），其他三种格式暂不做，并给出数据。回复里点名“体验优先”，说明它改变的决定：没有一次铺开五种格式。这是一个建议，产品方向仍由用户定（见 [别干等人](/principles/never-block-on-the-human)）。

### 值得学的地方

- “每个功能、控件、选项都得说得出存在的理由”，默认值从“加上”变成了“不加”。
- 把维护者也算作用户。这让这条原则同样适用于纯后端、纯工具代码。
- 最后一段明确了它和地基思维的边界，避免两条原则互相打架。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-experience-first` |
| `description` | 出现产品、UX 或功能范围上的取舍时用这条。在用户的愉悦（delight）和实现的方便之间，选前者；宁可上线少而精的功能，不上线多而糙的功能。 |
| `disable-model-invocation` | `true` |

### 体验优先

实现的方便和用户的愉悦冲突时，选愉悦。

- 每个功能、控件、选项都必须说得出存在的理由
- 少上线，上好的（打磨好的三个功能，胜过粗糙的十个）
- 先做原型再定（设计决策在一次性的 HTML 里改，比在生产代码里改便宜）
- 把细节做对（过渡、对齐、间距、反馈、错误状态）
- 收紧核心循环（每个功能都要服务于核心工作流，否则就别挡路）

用户是消费这份工作的人。对 UI 来说，是终端用户。对库或内部 API 来说，是 import 它的同事。下一个维护这段代码的工程师也是用户。用同样的方式掂量他们的体验，并从他们的角度解释影响。

地基要为体验服务。地基思维（Foundational thinking）管工作的*顺序*。这条原则管*目标*。

## 英文原文

::: details 展开英文原文（skills/principle-experience-first/SKILL.md）
<<< @/upstream/skills/principle-experience-first/SKILL.md{md}
:::
