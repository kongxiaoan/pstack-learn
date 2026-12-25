---
title: saveslot
kdevCard: false
---

# saveslot

> 各个 AI 共用的开源数据库，像 Git 一样留历史、能撤销。

<StarKdev repo="fluxvita/saveslot" name="saveslot" />

[官网](https://saveslot.ai) · [GitHub](https://github.com/fluxvita/saveslot) · [npm](https://www.npmjs.com/package/@fluxvita/saveslot) · Apache-2.0

## 它解决什么问题

你用 ChatGPT、Claude 或别的 AI 工具记东西：客户、订单、开支、跑步记录。每个工具各记各的，换一个 Agent 就查不到；记错了、改过了，也说不清是谁、什么时候、根据哪句话改的。

saveslot 给所有 Agent 一个共用的数据库，聊着天就能把这些事管起来。

## 三个特点

- **用 SQL 精确查询，不靠模糊猜测。** Agent 负责把你的话转成结构化写入，saveslot 负责校验、存储和 SQL 查询，核心路径不调用模型。
- **所有 Agent 共享同一份数据。** 本地用嵌入式 PGlite，服务器模式用 PostgreSQL。Claude Code、Codex、Cursor、Claude 桌面端、VS Code 和你的脚本读写同一个库。
- **完整历史、原话证据、显式冲突。** 所有状态都来自一条只追加的日志。每个值都保留时间线和原始出处。冲突的改动会停下来等你确认，不会悄悄覆盖原来的值。

## 举个例子

你对一个 Agent 说：“帮我记一下 Mia Wang 的订单”。它先查 `shop_order_book.orders`，发现这笔订单已经记过，就先问你要不要重复记。

另一个 Agent（比如 Codex）去查同一个库，能直接找到这笔订单，再结合库存表算出还剩多少货。

## 上手

本地优先，用命令行：

```bash
npm install -g @fluxvita/saveslot
saveslot setup
```

`saveslot setup` 会让你选一个模板，并把本机的 Claude Code、Codex 这类 Agent 接上。然后直接跟 Agent 说：

> 今天早上跑了 5 公里，28 分钟，感觉很轻松。

这条记录就会变成一行结构化数据，你的原话作为证据一起保存。换另一个接入的 Agent 也能查到它。

不想装在本地，也可以用托管版 [SaveSlot Cloud](https://app.saveslot.ai)，或者自己部署服务器。三种方式的区别见 [README](https://github.com/fluxvita/saveslot#readme)。

## 现成的 Agent Skills

saveslot 带了一批开源的 Agent Skills，表结构和工作流都配好了，覆盖记账和订阅、求职、健身记录、网店订单、客户关系、项目管理、行业跟踪等场景。列表见 [saveslot.ai/skills](https://saveslot.ai/skills/)。
