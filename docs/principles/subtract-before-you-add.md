---
title: 先减后加
---

# 先减后加 <Badge type="info" text="principle-subtract-before-you-add" />

> 安排新增、重构或重写的先后时，先删死代码、多余的校验和空壳引用，再在更简单的基础上构建。默认做减法。

## 导读

### 它解决什么问题

在一个有三个废弃导出格式的模块里加第四个导出格式，你得先读懂前三个，确认新代码不会影响它们，还要让新格式“风格一致”地融入那些没人用的代码。如果先把三个废弃格式删了，加新格式就是在一个干净的模块里写代码。

删除的顺序很重要。先加后删，删的时候还要担心新代码是不是依赖了旧代码；先删后加，新代码从一开始就只建立在需要的东西上。

### 在 pstack 里的位置

它属于 Core 组。[Refactoring 剧本](/playbooks/refactoring) 第 4 步就叫“先减后加”：在引入新形状之前，删死代码、压平只有一个调用方的包装层、去掉多余的校验、清理孤立的引用；第 8 步要求提交顺序是先一个删减提交，再重塑，再后续清理。[地基思维](/principles/foundational-thinking) 里“在这之前先删掉死代码”也是同一个意思。指南 [原则一页](/guide/08-principles) 给的用法是：Agent 要在三个现有适配器旁边再加一个时，说“use subtract before you add”。

原文还提到“简化提示词”。这一条说明 pstack 把同样的标准用在了给 Agent 写的文字上：多余的指令和模板也是死代码。

### 对照：违反 vs 遵守

场景：给导出模块加一个 Parquet 格式。

违反：直接往现有的分支里加。

```ts
export function exportData(rows: Row[], format: string, opts: ExportOpts = {}) {
  if (!Array.isArray(rows)) throw new Error('rows must be array'); // 类型已经保证了
  if (format === 'csv') return toCsv(rows, opts);
  if (format === 'tsv') return toTsv(rows, opts);       // 三年没人用
  if (format === 'xml') return toXml(rows, opts);       // 只有一个已删除的页面用过
  if (format === 'yaml') return toYaml(rows, opts);     // 从未上线
  if (format === 'parquet') return toParquet(rows, opts); // 新加的
  throw new Error('unknown format');
}
```

遵守：先单独提交一次删减，再加新格式。

```ts
// 提交 1：refactor(export): remove unused tsv/xml/yaml formats and redundant guard
//   删除 toTsv、toXml、toYaml 及其测试；用日志确认过去 90 天调用次数为 0
// 提交 2：feat(export): add parquet
type Format = 'csv' | 'parquet';
const exporters: Record<Format, (rows: Row[]) => Buffer> = { csv: toCsv, parquet: toParquet };
export const exportData = (rows: Row[], format: Format) => exporters[format](rows);
```

对外的接口面变小了（`format` 从任意字符串变成两个值），能力却多了一种格式。这就是原文说的“在相同或更小的接口面后面，让设计更简单、能力更强”。

### 一个场景

用户输入：

```text
/poteto-mode 给 skill 加一段说明，告诉 Agent 遇到 flaky test 要怎么处理。
```

Agent 的做法：它先读了这个 skill 现有的内容，发现已经有两段关于“测试失败怎么办”的说明，互相有重复，其中一段引用了一个已经删除的脚本。它先删掉重复和失效的部分，合并成一段，再在里面加上 flaky test 的处理方式。最终 skill 比原来还短了 6 行。回复里点名“先减后加”，说明它改变的决定：先合并了已有的两段说明，而不是追加第三段。

### 值得学的地方

- “默认做减法”把默认值设在了删除一侧。要保留什么，得说出理由。
- “按观察到的用法设计，不按臆想的边界情况设计”，再加上“规格没要求的校验器、解析器、防御，一个都不加”，正好对着 Agent 最爱多加防御的毛病。
- 它要求每次改动都让系统“比你来时稍微简单一点”。这是一个可以在每个 PR 上检查的持续标准。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-subtract-before-you-add` |
| `description` | 安排一次新增、重构或重写的先后时，用这条。先删掉死代码、多余的校验器和空壳引用，再在更简单的基础上构建。 |
| `disable-model-invocation` | `true` |

### 先减后加

演进一个系统时，先去掉复杂度，再构建。默认做减法。

把简化当成一项持续的投入。离开时，让设计比你来时稍微简单一点、能力更强一点，而对外的接口面（surface）不变或更小。

- 先安排删除，再安排构建
- 先砍，再打磨（先做到最小，再在质量上投入）
- 按观察到的用法设计，不按臆想的边界情况设计
- 规格没要求的校验器、解析器、防御，一个都不加
- 简化提示词（删掉重复的指令、过多的模板）
- 一份引用（reference）没有新内容时，删掉它，不要留一个空壳

## 英文原文

::: details 展开英文原文（skills/principle-subtract-before-you-add/SKILL.md）
<<< @/upstream/skills/principle-subtract-before-you-add/SKILL.md{md}
:::
