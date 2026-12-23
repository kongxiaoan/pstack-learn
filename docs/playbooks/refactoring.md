---
title: 重构
---

# 重构 <Badge type="info" text="refactoring" />

> 改结构，不改行为。先把现有行为钉死，再小步移动，最后证明行为没变、代码确实更好读了。

## 导读

### 它解决什么问题

Agent 做重构，常见三种翻车：一是没有任何保护就开始搬代码，靠“类型检查过了”说明没问题；二是重构着重构着顺手修了个 bug、加了个功能，审查的人分不清哪些改动是纯结构的；三是越重构层越多，新加的抽象让代码更难读。

这个剧本的契约很清楚：结构变，行为不变。先写特征测试（characterization test）或快照把当前行为钉住，“类型检查和 lint 不算钉子”；改动必须删掉分支或非法状态，不能只是加一层间接；最后用“读者负担是否降低”来判断这次重构值不值得留下，降不下来就撤回。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：用户要整理代码，不改功能。
- 和 [新功能](/playbooks/feature)（加行为）、[修 bug](/playbooks/bug-fix)（纠正行为）分开。发现了缺失的功能或真实的 bug，单独拆出去。
- 大型、跨领域的结构调整交给 [`figure-it-out`](/skills/figure-it-out)；这个剧本管中小规模。
- 目标形状跨函数边界时跑 [`architect`](/skills/architect)。
- 原则用得最密集的一个剧本：[为领域建模](/principles/model-the-domain)、[基础性思考](/principles/foundational-thinking)、[从第一性原理重新设计](/principles/redesign-from-first-principles)、[先减后加](/principles/subtract-before-you-add)、[懒惰协议](/principles/laziness-protocol)、[迁移调用方再删除旧 API](/principles/migrate-callers-then-delete-legacy-apis)、[证明它能用](/principles/prove-it-works)、[减轻读者负担](/principles/minimize-reader-load)、[按可验证单元排序](/principles/sequence-verifiable-units)。
- 最后跑 [开 PR](/playbooks/opening-a-pr)。

### 运作流程

1. 钉住行为契约：写特征测试、快照或等价性工具。
2. 说出代码缺的结构；形状已经清楚的朴素代码就留着。
3. 说出目标形状：如果今天从头写，模块、类型、调用图应该是什么样。
4. 先减后加：删死代码、合并只有一个调用方的包装函数、去掉多余校验。
5. 小步移动，每步保持钉子是绿的；API 改形状就在同一波迁移所有调用方并删掉旧 API。机械改动下派出去。
6. 在真实产物上证明行为没变。
7. 确认值得留下：读者负担降低了，否则撤回。
8. 整理成“删除 → 重塑 → 收尾”的提交顺序，开 PR。

### 例子

用户输入：

```text
/poteto-mode 把 billing/invoice.ts 整理一下，现在 600 行，谁都不敢动。不要改行为。
```

Agent 的做法：

1. 追踪发现 `buildInvoice()` 根据 `isTrial`、`isAnnual`、`hasCoupon`、`isLegacyPlan` 四个布尔值走 11 个分支。写一个等价性脚本：用生产环境脱敏后的 200 个订阅样本跑一遍，把输出存成快照。
2. 缺的结构是“套餐类型”：四个布尔值里有几种组合在业务上根本不存在（比如试用期又是年付）。
3. 目标形状：`type Plan = Trial | Monthly | Annual | Legacy`，每种一个定价函数，放进一张注册表。
4. 先删：`isLegacyPlan` 分支里有一段处理 2021 年前的老优惠码，数据库里已经没有这类数据，删掉；两个只被调用一次的包装函数合并。单独一个提交，快照仍然全绿。
5. 小步重塑：引入 `Plan`，迁移 `buildInvoice` 和另外 3 个调用方，同一波删掉四个布尔参数。机械的重命名下派给子代理，限定文件和名字。完成后用 `grep` 抽查字符串和注释里的旧名字，发现一处日志模板里还在用 `isAnnual`，补上。
6. 再跑等价性脚本，200 个样本输出逐字节一致。
7. 读者负担：分支从 11 个降到 4 个，非法组合在类型上无法表示。值得留下。
8. 三个提交：删除、引入 `Plan` 并迁移、收尾清理。开 PR。

回复：改了什么结构，用什么钉住的（200 个样本快照），等价性证明，读者负担变化（11 → 4 个分支），上线和撤回的内容。没有新行为。

### 值得学的地方

- **“类型检查和 lint 不算钉子。”** 这一句纠正了一个非常普遍的误解。能编译只说明形状对，不说明行为对。
- **用读者负担作为成功标准。** 不是“代码更优雅”这种主观说法，而是能数的东西：层数、分支数、隐藏状态。降不下来就撤回，重构不是为改而改。
- **重命名要抽查实际文件。** 字符串、文档、反向引用里的名字，IDE 重命名经常漏掉。剧本专门点出来，因为这是真实踩过的坑。

## 中文译文

### 重构

**契约归你。结构变，行为不变。** 这和新功能（添加行为）、修 bug（纠正行为）都不同。

如果清理过程中发现缺了某个功能，或者发现了真实的 bug，把它拆出去，先对着钉住的契约上线结构改动。允许重新设计，但要说出来，并路由到新功能剧本。大型或跨领域的结构工作属于 [**figure-it-out**](/skills/figure-it-out) skill。这个剧本处理聚焦到中等规模的改动。

1. 先钉住行为契约。追踪受影响的子系统，弄清契约，然后在任何结构移动之前，写一个特征测试、快照或等价性工具，捕获当前行为。如果这块区域没有测试覆盖，在动结构之前先写好钉子。类型检查和 lint 不算钉子。
2. 按 [**principle-model-the-domain**](/principles/model-the-domain)，说出代码缺的是什么结构。形状本来就清楚、而且是局部的，朴素的代码就留着。重塑必须删掉分支或非法状态，而不是增加间接层。
3. 说出目标形状。说明如果今天从头写，模块布局、类型和调用图应该是什么样（[**principle-foundational-thinking**](/principles/foundational-thinking)，[**principle-redesign-from-first-principles**](/principles/redesign-from-first-principles)）。如果目标跨函数边界，移动之前先跑 [**architect**](/skills/architect) skill 定形状。
4. 先减后加。引入新形状之前，删掉死代码，合并只有一个调用方的包装函数，去掉多余的校验器，清掉孤立的引用（[**principle-subtract-before-you-add**](/principles/subtract-before-you-add)）。能到达目标形状的最小改动才上线（[**principle-laziness-protocol**](/principles/laziness-protocol)）。“可能有用”的投机性清理要撤回。
5. 小步移动，每一步都保持行为不变，钉子保持绿灯。API 改形状时，在同一波里迁移所有调用方并删掉旧 API（[**principle-migrate-callers-then-delete-legacy-apis**](/principles/migrate-callers-then-delete-legacy-apis)）。不要兼容垫片，不要新旧两条路并行。每次重命名都对着实际文件抽查。重命名会悄悄漏掉字符串、文档和反向引用里的用法。把机械性的修改下派给一个子代理，用你配置的 refactoring 模型（默认 `claude-opus-5-5-xhigh-fast`），给它具体的范围（文件路径、要移动的名字、要保持的行为）。每个子代理的推理档位按活来定，见 Subagents 一节。
6. 在真实产物上证明行为没变，而不是“能编译”（[**principle-prove-it-works**](/principles/prove-it-works)）。较大的重塑要跑等价性检查：一个对比新旧输出的脚本，一份录好的基线在新代码上回放，或者用相应的操控 skill 在对应运行面上做一次冒烟运行。
7. 确认这次改动值得保留。成功标准是读者负担降低了（[**principle-minimize-reader-load**](/principles/minimize-reader-load)）。如果 diff 没有在任何地方减轻读者负担，撤回。
8. rebase 成小而有序的提交。先是删减提交，然后是重塑，再是后续清理。用 [**sequence-verifiable-units**](/principles/sequence-verifiable-units) 原则 skill 安排它们，让每个保持行为不变的切片在下一个之前都是绿的。执行 [**开 PR**](/playbooks/opening-a-pr)。

**回复：** 改变了什么结构，用什么钉子守住的，等价性证明，读者负担的变化，上线了什么、撤回了什么。没有新行为。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/refactoring.md）
<<< @/upstream/skills/poteto-mode/playbooks/refactoring.md{md}
:::
