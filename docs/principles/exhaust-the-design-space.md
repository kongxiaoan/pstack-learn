---
title: 穷尽设计空间
---

# 穷尽设计空间 <Badge type="info" text="principle-exhaust-the-design-space" />

> 遇到代码库里没有先例的新交互或架构决策，先做 2 到 3 个相互竞争的原型，并排比较，再定。

## 导读

### 它解决什么问题

模型对一个开放问题给出的第一个方案，往往只是它最先想到的那个，不一定是最好的。人也一样。没有先例可参照时，“先做一个看看”很容易变成“就它了”，因为第一个方案一旦写成代码，推翻它的成本就让人不想再试。

这条原则要求在定下来之前，花一点钱买几个对照组。2 到 3 个原型并排摆着，差别是看得见的，讨论就从“我觉得”变成了“你看这里”。

### 在 pstack 里的位置

它属于 Core 组。叶子文件正文只有一句补充，主规则在 `description` 里。它最直接的落地是 [Prototype 剧本](/playbooks/prototype)：剧本第 4 步要求把各个变体放到同一个切换器后面（按钮或快捷键），每个都标好名字，剧本原话是“这就是把穷尽设计空间做得很便宜”。在代码设计层面，[`/arena`](/skills/arena) 让几个子代理对同一份任务说明各做一版，也是同一个思路。

正文补的那一句也有用：产品设计里那些靠手感而不是逻辑判断的决定，也适用。动画曲线、拖拽的阻尼、弹层出现的时机，这些没法靠讨论得出结论，只能做出来摸一摸。

### 对照：违反 vs 遵守

场景：批量删除邮件之后，怎么让用户撤销。代码库里没有类似的交互。

违反：Agent 直接实现一个确认弹窗“确定删除 37 封邮件吗？”，写好状态管理、接口和测试，然后交付。后来才发现用户觉得每次都要点确认很烦。

遵守：在一个草稿目录里用一次性的 HTML 做三个变体，挂在一个切换器后面：

```ts
// scratch/undo-prototypes/main.ts
const variants = {
  A: confirmModal,      // 删除前弹窗确认
  B: toastWithUndo,     // 立即删除，底部 toast 提供 8 秒撤销
  C: trashFolder,       // 移入回收站，30 天后自动清空
} as const;

let current: keyof typeof variants = 'A';
document.addEventListener('keydown', (e) => {
  if (e.key in variants) { current = e.key as keyof typeof variants; render(variants[current]); }
});
```

然后对每个变体录一段操作视频，并排给用户看。选择依据是录像里看到的流程，不是口头描述。

### 一个场景

用户输入：

```text
/poteto-mode 设计一下多人同时编辑同一张表格时的冲突提示，先给我看几个方案。
```

Agent 的做法：它判断这是没有先例的交互，按 Prototype 剧本做了三个原型：行内高亮冲突、右侧冲突面板、先到先得加只读锁。每个都录了一段 15 秒的双窗口操作视频。回复里点名“穷尽设计空间”，说明它改变的决定：没有直接实现第一个想到的行内高亮方案，并给出自己的推荐和理由。

### 值得学的地方

- 数量给得很具体：2 到 3 个。少于 2 个没有对照，多于 3 个比较成本太高。
- 适用范围收得很窄：“没有先例”。有先例就照先例做，不必每个决定都开原型，这和 [懒惰协议](/principles/laziness-protocol) 不冲突。
- 正文点出“手感”类决定，等于承认有些设计问题根本不是逻辑问题。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-exhaust-the-design-space` |
| `description` | 面对代码库里没有先例的新 UI 交互或架构决策时用这条。做 2 到 3 个相互竞争的原型，并排比较之后再定下来。 |
| `disable-model-invocation` | `true` |

### 穷尽设计空间

它也适用于产品设计决策：用户体验取决于手感、而不是逻辑的时候。

## 英文原文

::: details 展开英文原文（skills/principle-exhaust-the-design-space/SKILL.md）
<<< @/upstream/skills/principle-exhaust-the-design-space/SKILL.md{md}
:::
