---
title: 懒惰协议
---

# 懒惰协议 <Badge type="info" text="principle-laziness-protocol" />

> 重构、评估 diff 大小，或者想加抽象、加层、往下层层传参的时候，偏向删除，偏向能解决问题的最小改动。

## 导读

### 它解决什么问题

Agent 写代码不累，所以它很少偷懒。让它加一个“移动端隐藏侧栏”的功能，它可能顺手建一个 `ResponsiveStrategy` 接口、两个实现、一个工厂，再把 `isMobile` 从顶层组件一路传到第六层。每一步看着都“更规范”，合起来是一个 400 行的 diff，解决的是一个 10 行的问题。

人类工程师的懒是有价值的：懒得写的代码就不会有 bug，懒得加的层就不用维护。这条原则要 Agent 学会这种懒。

### 在 pstack 里的位置

它是 Core 组的第一条，也是被剧本引用最多的原则之一。[Feature](/playbooks/feature)、[Refactoring](/playbooks/refactoring)、[Hillclimb](/playbooks/hillclimb) 剧本都用它控制 diff 的大小；[`arena`](/skills/arena) 在两个候选难分高下时，按这条选边界更干净、API 更小的那个；[`figure-it-out`](/skills/figure-it-out) 用它反对“对一个已经定下的设计再开一次 arena”。

有一个例外值得知道：[Prototype 剧本](/playbooks/prototype) 开头就说，它是唯一一个把懒惰协议的“最小改动”和验证标准倒过来的剧本。原型要的是快和多，不是小。

### 一点说明：名字里的“懒惰”

原文叫 Laziness Protocol。这里的懒是褒义：少写、少加、少改。叶子文件只有两条，核心思想在 `description` 里：偏向删除，偏向最小改动。“signal threading” 指的是把一个标志或回调从上层一层层传到下层，这里译作“层层传参”。

### 对照：违反 vs 遵守

场景：在窄屏下隐藏侧栏、缩小表格、折叠工具栏。

违反：同一个决策在六个地方各做一次。

```tsx
function Sidebar() {
  if (window.innerWidth < 768) return null;
  // ...
}
function DataTable() {
  const dense = window.innerWidth < 768;
  // ...
}
function Toolbar() {
  const collapsed = window.innerWidth <= 768; // 注意：这里写成了 <=，和别处不一致
  // ...
}
```

另一种违反：为此新建一个抽象层。

```ts
interface LayoutStrategy { sidebar(): boolean; tableDensity(): 'dense' | 'normal'; toolbar(): 'full' | 'collapsed'; }
class MobileLayoutStrategy implements LayoutStrategy { /* ... */ }
class DesktopLayoutStrategy implements LayoutStrategy { /* ... */ }
class LayoutStrategyFactory { /* ... */ }
```

遵守：一个地方做决定，往下传一个简单的结果。

```tsx
// useLayout.ts：唯一的事实来源
export const useLayout = () => (useMediaQuery('(max-width: 767px)') ? 'compact' : 'full');

function Sidebar() {
  if (useLayout() === 'compact') return null;
  // ...
}
```

阈值只写一次，不会再出现 `<` 和 `<=` 不一致的问题，也没有新增任何类型层级。

### 一个场景

用户输入：

```text
/poteto-mode 订单列表接口加一个按状态过滤的参数。
```

Agent 的做法：它发现查询函数已经接受一个 `where` 对象，于是只在路由层把 `status` 参数解析后放进 `where`，diff 只有 12 行。它没有新建 `OrderFilterBuilder`，也没有顺手把分页逻辑“重构得更通用”。回复里点名“懒惰协议”，说明它改变的决定：复用了已有的 `where` 参数，没有新增过滤器抽象。

### 值得学的地方

- “行数少胜过‘优雅’的样板代码”，给“优雅”打了引号。很多样板代码的优雅只是看起来整齐。
- “合并决策”其实是 DRY 的一个更精确的版本：要去重的是决策，不是长得像的代码行。
- 它和 [减轻读者负担](/principles/minimize-reader-load)、[先减后加](/principles/subtract-before-you-add) 是一组。三条合起来，就是 pstack 对“简单”的完整定义。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-laziness-protocol` |
| `description` | 重构、评估 diff 大小，或者想加抽象、加层、层层传参（signal threading）的时候用这条。偏向删除，偏向能解决问题的最小改动。 |
| `disable-model-invocation` | `true` |

### 懒惰协议

- **合并决策。** 同一个选择不要在多个地方重复做。把它放到唯一的事实来源后面，把结果作为一个简单的标志传下去。
- **最小化 diff。** 做能解决问题的最小改动。行数少，胜过“优雅”的样板代码。

## 英文原文

::: details 展开英文原文（skills/principle-laziness-protocol/SKILL.md）
<<< @/upstream/skills/principle-laziness-protocol/SKILL.md{md}
:::
