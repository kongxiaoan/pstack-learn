---
title: 把教训写进结构
---

# 把教训写进结构 <Badge type="info" text="principle-encode-lessons-in-structure" />

> 同一条指令你第二次写出来，或者同一种纠正反复出现时，别再加文字。把它做成 lint、元数据标记、运行时检查或脚本。

## 导读

### 它解决什么问题

团队里常见的循环：评审时说“别从 `internal/` 目录直接 import”，下周又说一遍，然后把它写进 AGENTS.md，再过一个月，AGENTS.md 已经三百行，Agent 照样从 `internal/` import。文字规则会被淹没、被误读、被遗忘。一条 lint 规则不会。

对 Agent 来说这个问题更严重。每多一句指令，就多占一点上下文，也稀释了其他指令的权重。规则越写越多，单条规则被遵守的概率反而下降。

### 在 pstack 里的位置

它是 Meta 组里唯一的一条，管的是“怎么改进这套系统本身”。引用它的地方很多：[`figure-it-out`](/skills/figure-it-out) 在收尾时要求把反复出现的纠正做成关卡、lint、检查或脚本；[`show-me-your-work`](/skills/show-me-your-work) 要求优先用已提交的脚本产出证据；[`no-prose`](/skills/no-prose) 在删减文字之前先应用这条；[`/correct`](/skills/correct) 则把它用到整个仓库上。

### 一点说明：叶子文件只写了后半句

这条原则的叶子 `SKILL.md` 正文没有重复主规则，只写了两种补充情况。主规则在 frontmatter 的 `description` 和 [`poteto-mode`](/entry/poteto-mode) 的索引里：“把规则写成 lint、元数据标记、运行时检查或脚本，不要再加文字”。正文补的是：

- 没法编码的教训（需要判断），就让指令更显眼，再配一个失败案例。
- 能结构化修复的，就只用结构化修复，把那段文字删掉。指令只是症状。

### 对照：违反 vs 遵守

违反：第三次在评审里看到同一个问题，在 AGENTS.md 里再加一行。

```md
<!-- AGENTS.md -->
- 不要从 `src/billing/internal/` 直接 import，走 `src/billing/index.ts`。
- 再说一次：真的不要从 internal import。
```

遵守：做成 lint 规则，然后删掉那两行文字。

```js
// eslint.config.js
export default [
  {
    files: ['src/**/*.ts'],
    ignores: ['src/billing/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: ['**/billing/internal/**'], message: '走 src/billing/index.ts' }],
      }],
    },
  },
];
```

推论说的就是第二步：规则进了 lint，AGENTS.md 里的那两行就该删掉。两边都留着，文字只会变成过期的噪声。

再看一个没法编码的例子。“PR 描述要先讲为什么”需要判断，lint 不了。这时按原文做：把这条放到 PR 模板的第一行，再附一个反例：“改了 `retry.ts`”（只讲改了什么）对比“重试会在限流时放大流量，所以改成指数退避”（讲了为什么）。

### 一个场景

用户输入：

```text
又是 Agent 忘了跑 pnpm typecheck 就说做完了，这是这周第三次。
```

Agent 的做法：它没有在规则文件里再加一句“记得跑 typecheck”，而是在仓库的 pre-push hook 和 CI 里加上 `pnpm typecheck`，并把规则文件里那句已经失效的提醒删掉。回复里点名“把教训写进结构”，说明它改变的决定：用 hook 代替了新增一条文字规则。

### 值得学的地方

- 触发条件是“第二次”。不是第五次，也不是“觉得重要的时候”。门槛低，所以能早早拦住规则膨胀。
- 推论“指令只是症状”很犀利：同一条指令需要反复写，说明结构上缺了东西。
- 它承认有些教训编码不了，并给出了退路：更显眼，加失败案例。没有假装一切都能自动化。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-encode-lessons-in-structure` |
| `description` | 当你发现自己第二次写同一条指令，或者注意到同一种纠正反复出现时，用这条。把规则写成 lint、元数据标记、运行时检查或脚本，不要再加文字。 |
| `disable-model-invocation` | `true` |

### 把教训写进结构

如果这条教训需要判断、没法编码，就把指令放到更显眼的位置，并加一个失败模式的例子。

**推论：** 如果修复是结构性的，就只用结构性的修复。指令只是症状。

## 英文原文

::: details 展开英文原文（skills/principle-encode-lessons-in-structure/SKILL.md）
<<< @/upstream/skills/principle-encode-lessons-in-structure/SKILL.md{md}
:::
