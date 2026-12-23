---
title: 造杠杆
---

# 造杠杆 <Badge type="info" text="principle-build-the-lever" />

> 只要工作不简单，就先造一个能完成它或证明它的工具（codemod、脚本、生成器、可重跑的检查），而不是手工做。这个工具就是评审者可以重跑的产物。

## 导读

### 它解决什么问题

Agent 手工改 40 个文件，改完说“都改好了”。评审者能做的只有两件事：一个个翻 diff，或者选择相信。两样都不好。手工改还有一个问题：改到第 30 个文件时，上下文已经很长，Agent 开始漏改、改错，自己却察觉不到。

如果改动是一个 codemod 做的，评审者看的就是这个 codemod，几十行。可以重跑，可以在别的分支上跑，还能看到它对第一个文件的效果和手工改的一样。

注意这条原则的门槛：是“简不简单”，不是“重不重复”。一次性的分析、一次复杂的检查，只要不简单，也该写成脚本。

### 在 pstack 里的位置

它属于 Core 组。剧本里有几处直接用它：[Hillclimb 剧本](/playbooks/hillclimb)要求先造测量工具、证明它够灵敏，然后冻结；[Worktree cleanup 剧本](/playbooks/worktree-cleanup)用一个审计脚本 `worktree-audit.sh` 来给 worktree 分类。指南的 [原则一页](/guide/08-principles) 补了一句：Agent 一直手工重复同一件事时，让它把自己希望有的工具或 skill 写出来。

### 怎么用

1. 第一个单元手工做，确认正确的结果长什么样。
2. 造工具，在这个单元上重跑，结果要和手工的一致。
3. 让工具能安全地重跑（参考 [让操作幂等](/principles/make-operations-idempotent)）。
4. 用工具做完剩下的。
5. 工作的寿命超过这次会话，就把工具提交进仓库。

如果非要并行铺开给子代理，就把做法、验证约定和边界写成一个 skill，子代理只读不改。

### 对照：违反 vs 遵守

场景：把 `logger.warn(msg, ctx)` 全部换成 `logger.log('warn', msg, ctx)`，涉及 60 多个调用点。

违反：Agent 逐个文件打开、手工替换，最后回复“已全部替换”。diff 有 60 个文件，没有任何可重跑的东西。

遵守：先手工改一个文件，再写一个 `ts-morph` codemod，在那个文件上跑一遍，确认输出和手工的一致：

```ts
// scripts/codemod-logger-warn.ts
import { Project, SyntaxKind } from 'ts-morph';

const project = new Project({ tsConfigFilePath: 'tsconfig.json' });
let changed = 0;
for (const call of project.getSourceFiles().flatMap((f) => f.getDescendantsOfKind(SyntaxKind.CallExpression))) {
  const expr = call.getExpression().getText();
  if (expr !== 'logger.warn') continue;
  call.getExpression().replaceWithText('logger.log');
  call.insertArgument(0, "'warn'");
  changed++;
}
await project.save();
console.log(`rewrote ${changed} calls`);
// 重跑安全：第二次运行时已经没有 logger.warn，changed 为 0
```

再配一个检查：`rg -n "logger\.warn\(" src | wc -l` 输出 0。diff 里有脚本，评审者只需要读脚本和抽查几处结果。

### 一个场景

用户输入：

```text
/poteto-mode 统计一下过去 30 天每个服务的 5xx 比例，找出最差的三个。
```

Agent 的做法：它没有在对话里一段段贴日志再心算，而是写了一个 30 行的脚本，读日志导出文件，按服务聚合，输出一张表。回复里给出表和脚本路径，并说明“按造杠杆原则写成了脚本，你可以换个时间窗口重跑”。

### 值得学的地方

- “用了这条原则，就会产出一个文件”把一条抽象原则变成了可检查的事实。diff 里没有脚本，就是没用。
- “确定性的工具胜过并行铺开”是对 Agent 时代很有针对性的提醒。开十个子代理手工改，比一个脚本更贵，也更难验证。
- 最后一条“绝不造框架”防止这条原则走向反面：为了一次迁移写出一个通用迁移平台。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-build-the-lever` |
| `description` | 适用于任何不简单的工作，不只是批量的活：改代码、迁移、分析、检查。造一个工具来完成它或证明它（codemod、脚本、生成器，或者一个让子代理照着做的 skill），不要手工做。这个工具就是评审者可以重跑的产物。 |
| `disable-model-invocation` | `true` |

### 造杠杆

工作不简单时，造一个完成它的工具（codemod、脚本、生成器或可重跑的检查），不要手工做。门槛是简不简单，不是重不重复。只有一两处一眼就明白的改动，才可以不造工具。

- 第一个单元手工做，然后造工具，在这个单元上重跑它来证明它。让它可以安全地重跑。
- 确定性的工具胜过并行铺开。真要并行铺开时，把做法（recipe）、验证约定（verification contract）和边界（fences）写成一个 skill，下派的子代理只能读，不能改。
- 用了这条原则，就会产出一个文件。diff 里没有脚本、codemod、生成器或给下派子代理的 skill，就说明你没用它。工作的寿命比这次会话长时，把它提交。
- 造能完成或证明这件事的最小脚本，绝不造框架。

## 英文原文

::: details 展开英文原文（skills/principle-build-the-lever/SKILL.md）
<<< @/upstream/skills/principle-build-the-lever/SKILL.md{md}
:::
