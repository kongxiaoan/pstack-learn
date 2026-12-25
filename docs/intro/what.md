---
title: pstack 是什么
---

# pstack 是什么

> 一套装进 Cursor 或 Claude Code 的 skill 合集。作者把自己写代码的习惯写成了 Agent 能照着做的规则和流程。

## 一句话

pstack 是 [cursor/plugins](https://github.com/cursor/plugins/tree/main/pstack) 仓库里的一个插件，作者是 poteto（Lauren Tan）。她在 React 核心团队做 React Compiler，在 Meta、Netflix 写过很多年代码，现在在 Cursor。

她觉得 AI 写的代码有个普遍问题：写得多、写得快，但质量差。pstack 的口号是 **if you want to go fast, go deep first**，想快先得深。它的目标不是让 Agent 多产出代码，而是让它少写、写对、写完能证明是对的。

## 它解决什么问题

拿一个常见场景来说。你让 Agent 修一个“页面滚动每 750ms 抖一下”的 bug，没有约束的 Agent 往往会这样做：

1. 读几个文件，猜一个原因；
2. 加一段“可能有用”的防抖代码；
3. 跑一下单元测试，通过了，告诉你修好了。

问题是它根本没复现过这个 bug，也不知道加的代码有没有用。

装了 pstack 以后，同一个任务会走 [bug-fix 剧本](/playbooks/bug-fix)：

1. 先自己把 bug 复现出来，复现不了就加埋点、造条件，直到它出现；
2. 列出几个可能的原因，用运行时证据一个个排除；
3. 找到根因后，派一个子代理去改；
4. 在原来复现的地方再跑一遍，确认 bug 不见了；
5. 提交时先提交“失败的复现”，再提交修复，历史里能看到前后对比。

做完以后，Agent 给你的回复里要原样贴出两段运行结果：修复前跑复现步骤是失败的，修复后再跑一次通过了。你不用听它说“修好了”，自己看这两段输出就能判断。

剧本还有一条硬规矩：每一行改动都要有运行时证据撑着。像开头那段“加个防抖，可能有用”的代码，没有证据说明它解决了问题，只是一个猜测，不准合进去。后来证据推翻了某个猜测，为这个猜测加的代码也要删掉。

## 它由什么组成

| 部分 | 数量 | 作用 |
|---|---|---|
| 入口 skill `poteto-mode` | 1 | 看任务属于哪一类，挑剧本，按需调别的 skill |
| 剧本 playbook | 22 | 每类活的标准步骤：修 bug、做功能、调性能、盯 PR…… |
| 工具 skill | 35 | 每个只做一件事：讲代码、多模型比稿、对抗评审、去 AI 腔…… |
| 原则 skill | 24 | 很短的工程原则，用到哪条读哪条 |
| 子代理定义 | 2 | `poteto-agent` 干活，`comment-sicko` 专挑注释的毛病 |
| 官方指南 | 11 章 | 从安装到通宵跑任务的教程 |
| benny 自动化 | 1 套 | 一个接 Slack 问题报告、自动分诊和复现的示例 |

详细的目录说明见 [物理结构](/structure/physical)，它们怎么配合见 [架构设计](/structure/architecture)。

## 它的几个核心主张

这些主张贯穿全部文件，读的时候可以留意：

- **证据优先。** 验证要对着真东西做。“编译通过”“单元测试过了”“Agent 说好了”都不算。见 [prove-it-works](/principles/prove-it-works)。
- **偏向删除。** 能少写就少写，先删掉没用的再加新的。见 [laziness-protocol](/principles/laziness-protocol) 和 [subtract-before-you-add](/principles/subtract-before-you-add)。
- **先定数据结构，再写逻辑。** 见 [foundational-thinking](/principles/foundational-thinking)。
- **规则要写进结构里。** 同一句话说第二遍，就该改成 lint、类型或脚本。见 [encode-lessons-in-structure](/principles/encode-lessons-in-structure) 和 [correct](/skills/correct)。
- **多模型互相检查。** 重要的设计让几个厂商的模型各做一版再挑；重要的改动让它们轮流来挑错。见 [arena](/skills/arena) 和 [interrogate](/skills/interrogate)。
- **可撤回的事不问人。** Agent 自己选、自己做，做完说明选了什么。只有部署、删数据、强推共享分支、对外发消息这类事才停下来。

## 本站基于的版本

本站内容来自 cursor/plugins 仓库 `main` 分支的提交 `559923e`（2026-12-22），pstack 版本 `0.15.51`。pstack 更新很频繁，读的时候如果发现和最新版对不上，以 GitHub 上的原文为准。原文用 MIT 许可发布，本站的英文原文部分按原样转载。
