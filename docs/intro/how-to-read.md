---
title: 怎么读这个站
---

# 怎么读这个站

> 先看结构，再看入口，然后按兴趣挑剧本和 skill。每页都是“讲解 → 译文 → 原文”三段。

## 推荐顺序

**只有一小时：**

1. [物理结构](/structure/physical)：知道东西都放在哪
2. [架构设计](/structure/architecture)：知道它们怎么配合
3. [一次任务的完整旅程](/structure/lifecycle)：用一个例子把前两篇串起来
4. [入口 poteto-mode](/entry/poteto-mode)：整个系统最重要的一个文件

**想系统学：** 在上面的基础上继续读

5. [poteto-agent](/agents/poteto-agent) 和 [worker.md](/agents/worker)：规则怎么传给子代理
6. [剧本总览](/playbooks/)，然后精读 [bug-fix](/playbooks/bug-fix)、[feature](/playbooks/feature)、[opening-a-pr](/playbooks/opening-a-pr)
7. [原则总览](/principles/)
8. 多模型编排三件套：[arena](/skills/arena)、[swarm](/skills/swarm)、[interrogate](/skills/interrogate)
9. [能带走什么](/takeaways)

**想自己写 skill：** 重点看 [authoring-a-skill 剧本](/playbooks/authoring-a-skill)、[correct](/skills/correct)、[no-prose](/skills/no-prose)、[automate-me](/skills/automate-me)，以及官方指南的 [第 9 章](/guide/09-make-it-yours)。

## 每页的三段

**导读** 是用我们自己的话写的讲解：这个文件解决什么问题，在体系里被谁调用，怎么运作，再配一个具体例子。

**中文译文** 是原文的完整翻译，一句不漏，不增不删，标题、编号和列表都和原文对齐。翻译时尽量按中文的说话习惯来，长句拆短，祈使句保留祈使语气。原文里 only、never、unless、before 这类限定词就是规则本身，一个都不能丢。

**英文原文** 默认折叠，点开就能看到原文件的完整内容。原文在构建网站时直接从快照文件嵌入，没有经过手抄，可以放心拿来核对译文。

## 术语

全站统一用这些译法，读的时候遇到可以对照：

| 英文 | 本站译法 | 说明 |
|---|---|---|
| skill | skill | 一份 `SKILL.md`，Agent 按需加载的说明书 |
| playbook | 剧本 | 某类任务的标准步骤 |
| principle | 原则 | 一条工程原则，也是一个 skill |
| subagent | 子代理 | 由当前会话派出去干活的另一个 Agent |
| runner | 主会话 | 收到 `/poteto-mode` 的那个会话，负责跑剧本 |
| delegate | 下派的子代理 | 主会话派出去的子代理 |
| operator | 操作者 | 使用 pstack 的那个人 |
| harness | 宿主 | Cursor、Claude Code 这类跑 Agent 的程序 |
| surface | 运行面 | 功能实际运行的地方：UI、IDE、CLI |
| bar | 验收标准 | 判断一件事算不算做完的标准 |
| slop | 糙活 | AI 堆出来的低质量代码或文字 |
| land | 合入 | 把 PR 合进主分支 |
| blast radius | 影响范围 | 一个改动可能波及的地方 |

## 一些背景知识

如果你还不熟悉这些概念，先看一下：

- **skill**：一个文件夹，里面有一份 `SKILL.md`。开头的 frontmatter 写名字和描述，宿主把描述放进 Agent 的“可用 skill 列表”，Agent 觉得用得上时再读全文。pstack 几乎所有 skill 都设了 `disable-model-invocation: true`，意思是 Agent 不会自己去加载，只能由人输入 `/名字` 或者由别的 skill 指名调用。
- **子代理**：主会话可以用 Task 工具（Claude Code 里叫 Agent 工具）派出另一个 Agent，给它一份任务说明，它在自己的上下文里干完活，交回一份报告。子代理不能再派子代理，这一点对 pstack 的架构影响很大，见 [poteto-agent](/agents/poteto-agent)。
- **worktree**：git 的功能，同一个仓库可以在不同目录检出不同分支。多个子代理并行改代码时，各用一个 worktree 互不干扰。
