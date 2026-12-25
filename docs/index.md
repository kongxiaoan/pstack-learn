---
layout: home
title: 土豆姐的 pstack

hero:
  name: 土豆姐的 pstack
  text: 把一套 Agent 工作流拆开来看
  tagline: pstack 是土豆姐（poteto）放在 Cursor 官方插件仓库里的一套 skill，她用它让 Agent 少写代码、写对代码。这里从文件结构讲到架构设计，再逐个讲入口、剧本、原则和工具 skill，每页都附中文译文和英文原文。
  image:
    src: /logo.png
    alt: 土豆姐捧着烤红薯
  actions:
    - theme: brand
      text: 从这里开始
      link: /intro/what
    - theme: alt
      text: 直接看架构
      link: /structure/architecture

features:
  - title: 物理结构
    details: 60 个 skill、22 个剧本、2 个子代理定义，各自放在哪、用什么格式、怎么被宿主加载。
    link: /structure/physical
  - title: 架构设计
    details: 入口 → 剧本 → 工具 skill → 原则四层，以及规则怎样一层层传给子代理。
    link: /structure/architecture
  - title: 入口 poteto-mode
    details: 110 行的路由文件，逐段精读。所有任务都从这里进来。
    link: /entry/poteto-mode
  - title: 22 个剧本
    details: 修 bug、做功能、调性能、盯 PR、通宵自动跑，每种活怎么一步步干。
    link: /playbooks/
  - title: 24 条原则
    details: 每条都很短，配上违反和遵守的对照例子。
    link: /principles/
  - title: 中英对照
    details: 每页先讲解，再给完整译文，最后可以展开英文原文逐句核对。
    link: /intro/how-to-read
---

<div class="home-section">

## 站长的另一个项目：kdev

pstack 管的是 Agent 怎么干活。[kdev](https://kongxiaoan.github.io/kdev/) 管的是 Agent 写出来的移动端代码长什么样。

你只熟悉一端，Agent 能帮你写完其他端，但写完之后别的端基本看不懂。kdev 让 Android、iOS、Flutter、React Native 都用同一套三层 + MVVM 架构，Agent 必须照着写：

- **看得懂**：每一端的分层和类名都一样，`ViewModel → UseCase → Repository` 在哪端读法都相同。
- **找得到**：`kdev where OrderListViewModel` 列出这个类在每一端的文件。
- **管得住**：做新功能，Agent 先交方案，kdev 对照架构检查，你点头了它再写代码。

命令行给你用，MCP server 给 Agent 用，Claude Code、Codex、Cursor 都能接。

```bash
npm install -g @kongpingan/kdev
kdev create app
```

<StarKdev />

[文档站](https://kongxiaoan.github.io/kdev/) · [GitHub](https://github.com/kongxiaoan/kdev)

> 本站是非官方的个人学习笔记，与 pstack 作者和 Cursor 无关。

</div>
