---
title: 说人话
---

# 说人话 <Badge type="info" text="bro" />

> Agent 上一条回复满是术语、看不懂时用。让它用大白话把上一条重说一遍，更简单，更短。

## 导读

### 它解决什么问题

Agent 长时间干活之后，回复会越来越像写给自己看的笔记：缩写、内部代号、文件路径、“已对 P2 路径做幂等化处理”。干活的时候这些信息有用，你回来看时却读不懂。

bro 只做一件事：把上一条消息重说一遍，去掉术语，说得连贯、简单、简短，像一个人跟另一个人说话。

### 在 pstack 里的位置

- 操作者直接用 `/bro`。
- [ketchup](/skills/ketchup) 明确借用了 bro 的**语气**，但不借用它的任务：ketchup 要的是“用 bro 那样的大白话做进度汇报”，而不是重述上一条消息。

### 一个例子

Agent 的上一条回复：

```text
已在 feat/idem-key 上 rebase 至 main@a3f9，修复 IdemStore TTL 竞态（见 TestTTLRace），
CI 绿；swarm 6/6 PASS，BLOCKED 0；待你 ack 后 squash 合入。
```

操作者输入 `/bro`，Agent 回答：

```text
防止重复扣款的那个改动已经修好了。之前有个小 bug：记录过期的那一刻
如果正好来了重复请求，可能会漏判，现在不会了。所有检查都过了。
你点头我就合进去。
```

### 值得学的地方

1. **把“说人话”做成一个按钮。** 每次都打字说“能不能说简单点”很累，也容易越说越长。一个三个字母的命令，成本几乎为零。
2. **语气可以被其他 skill 复用。** ketchup 直接引用“bro 的语气”，不用再把一整套写作要求重写一遍。

## 中文译文

**Frontmatter**

| 键 | 值 |
|---|---|
| `name` | `bro` |
| `description` | 用直白的人话、不带术语，重述上一条消息。 |
| `disable-model-invocation` | `true`（模型不会自动加载这个 skill，只能由斜杠命令或其他 skill 显式调用） |

重述你的上一条消息。别再用术语，把话说连贯。说得更简单、更简洁，就像一个人跟另一个人说话那样。

## 英文原文

::: details 展开英文原文（skills/bro/SKILL.md）
<<< @/upstream/skills/bro/SKILL.md{md}
:::
