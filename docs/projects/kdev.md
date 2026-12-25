---
title: kdev
kdevCard: false
---

# kdev

> 会一端，就能带着 AI 做完所有移动端。业务和代码往哪走，始终你说了算。

<StarKdev />

[文档站](https://kongxiaoan.github.io/kdev/) · [GitHub](https://github.com/kongxiaoan/kdev) · [npm](https://www.npmjs.com/package/@kongpingan/kdev) · Apache-2.0

## 它解决什么问题

你只熟悉一端，Agent 能帮你写完其他端。但写完之后，除了自己那一端，其他的基本看不懂。就连自己那一端，Agent 写多了、没了章法，也一样看不明白。

举个例子：你是写 Android 的，让 Agent 加了个 iOS 功能，跑起来没问题。过两周出了 bug，你打开 iOS 工程，不知道从哪个文件看起。这时候一般会卡在三件事上，kdev 就管这三件：

1. **代码看不懂。** 每一端的分层和类名都一样。你在 Android 上怎么看 `ViewModel → UseCase → Repository`，在 iOS 上就怎么看。Swift 语法不熟没关系，业务规则在 UseCase 里，去那儿看就行。
2. **地方找不到。** 敲一句 `kdev where OrderListViewModel`，这个类在每一端的哪个文件，全列出来，测试用例也能这么找。
3. **写完才发现方向不对。** Agent 动手之前得先交方案：哪些用现成的、哪些要新建、分几层、测什么。kdev 先查一遍合不合架构，再给你看。这时候代码还没写，改起来不费事。

## 一套架构，四个平台

kdev 建立在“三层架构 + MVVM”之上：

- **Domain 是核心**：业务实体、业务规则（UseCase）和数据接口（Repository），不依赖任何其他层。
- **Presentation 和 Data 在外圈**：都依赖 Domain，彼此不引用。Data 负责实现 Domain 定义的接口。
- **需要几层就用几层**：没有业务规则的列表页不需要 UseCase，ViewModel 直接调 Repository。

一次用户操作沿着 `Screen → ViewModel →（UseCase）→ Repository → DataSource` 往里走，数据再原路返回。看类名的后缀就知道它在哪一层，Android、iOS、Flutter、React Native 都一样。

## 上手

需要 Node.js 22 或更高版本：

```bash
npm install -g @kongpingan/kdev
kdev create app
```

`kdev create app` 会问 App 名称、包名、目录和平台，可以只选一个平台，也可以全选。

给 Agent 接上 MCP server，以 Claude Code 为例：

```bash
claude mcp add --scope user kdev -- kdev mcp
```

Codex、Cursor、DeepSeek Harness、WorkBuddy 的接法见 [README](https://github.com/kongxiaoan/kdev#readme)。

## 现在能用什么

kdev 还是早期预览版（0.4）。`create app`、`module`、`build`、`where`、`analyze`、`spec check`、`check` 和 MCP server 已经能用，`kdev --help` 里的其他命令还在计划中。
