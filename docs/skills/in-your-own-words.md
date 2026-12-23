---
title: 用你的话复述目标
---

# 用你的话复述目标 <Badge type="info" text="in-your-own-words" />

> 让 Agent 用自己的话说一遍：它理解的用户目标是什么，用户想解决什么问题。开工前用来对齐，或者在对话跑偏时拉回来。

## 导读

### 它解决什么问题

Agent 最常见的失败不是能力不够，而是做对了一件用户没要的事。用户说“把这个接口改快点”，Agent 可能理解成加缓存，用户其实想的是去掉一次多余的网络请求。这种偏差在动手之前花十秒就能发现，做完再发现就是几个小时。

这个 skill 只有一句话：用自己的话复述用户的目标和要解决的问题。关键在“自己的话”。照抄用户原话暴露不了任何误解，换个说法才能看出 Agent 到底理解成了什么。

### 在 pstack 里的位置

- [interrogate](/skills/interrogate) 的第一步用它复述改动意图。这份复述是后面判断“这个失败算不算违背意图”的标准，所以复述错了，整个审查的取舍都会错。
- [poteto-mode](/entry/poteto-mode) 的第一条触发规则做的是同一件事：第一条消息先复述用户的目标和能达成它的最小改动，然后再开工。
- 官方指南 [第 2 章](/guide/02-poteto-mode) 把它和 [sharpen](/skills/sharpen)、[reframe](/skills/reframe) 一起列为调整对话方向的小工具。

### 一个例子

操作者在一段长对话里来回改了几次需求，感觉 Agent 有点跑偏，输入 `/in-your-own-words`。Agent 回答：

```text
我理解你要的是：让新用户第一次打开应用时，不用登录就能浏览商品列表。
你想解决的问题是注册转化率低，你怀疑原因是登录墙挡在了太前面。
所以范围是“未登录可浏览”，不包括购物车和收藏。
```

操作者看完回复：“不对，收藏也要能用，存在本地就行。”一次纠正，省掉了后面的返工。

### 值得学的地方

1. **最短的 skill 也可以有用。** 整个 skill 一句话，价值在于它有个名字，可以被 `/in-your-own-words` 一键调出，也可以被 interrogate 这样的 skill 按名字引用。
2. **复述要求换说法。** 这是检验理解的标准做法，人和人对齐需求时也一样。

## 中文译文

**Frontmatter**

| 键 | 值 |
|---|---|
| `name` | `in-your-own-words` |
| `description` | 用你自己的话复述：你认为用户的目标是什么，他们想解决什么问题。用于 `/in-your-own-words`。 |
| `disable-model-invocation` | `true`（模型不会自动加载这个 skill，只能由斜杠命令或其他 skill 显式调用） |

用你自己的话复述：你认为用户的目标是什么，他们想解决什么问题。

## 英文原文

::: details 展开英文原文（skills/in-your-own-words/SKILL.md）
<<< @/upstream/skills/in-your-own-words/SKILL.md{md}
:::
