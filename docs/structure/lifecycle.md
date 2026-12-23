---
title: 一次任务的完整旅程
---

# 一次任务的完整旅程

> 用一个虚构的“加功能”任务，从用户敲下 `/poteto-mode` 开始，看 pstack 的每一层机制在什么时候起作用。

## 任务

假设你在维护一个笔记应用，想加一个功能：

```text
/poteto-mode 笔记列表加一个“按标签筛选”，标签可以多选，筛选条件要能保存在 URL 里。
```

下面每一步都标出用到了哪个文件。

## 第 1 步：复述目标

**用到：** [poteto-mode](/entry/poteto-mode) 的第一条 Non-negotiable

主会话第一句话不是开始写代码，而是复述：

> 目标：笔记列表支持多选标签筛选，筛选状态写进 URL，刷新和分享链接后状态还在。最小改动：在列表页加筛选组件，把选中的标签同步到 `?tags=` 查询参数，列表按它过滤。不改数据模型。

这一步看起来多余，其实很有用。如果 Agent 理解错了（比如以为要在服务端加索引），你在第一句话就能发现，不用等它写完一堆代码。后面所有子代理的任务说明、PR 的 `## Why`，也都以这段目标开头。

## 第 2 步：挑剧本

**用到：** poteto-mode 的 Playbooks 一节

这是“新增行为”，对上 [feature 剧本](/playbooks/feature)。主会话打开 `playbooks/feature.md`，把 8 个步骤原样抄进 todo 列表：

```text
☐ 1. 梳理受影响的子系统
☐ 2. 用 architect 定结构
☐ 3. 写吞吐检查点（四项）
☐ 4. 把写代码的活下派给子代理
☐ 5. 在对应的运行面上验证
☐ 6. 整理成小而有序的提交
☐ 7. 设计有争议就 interrogate
☐ 8. 跑 Opening a PR
```

## 第 3 步：梳理子系统

主会话读列表页组件、路由、状态管理，弄清楚：标签数据从哪来，列表现在怎么渲染，URL 参数现在有没有被别的功能占用。

如果代码量大，它会把“读代码”这种占上下文的活交给子代理，自己只看总结。这是 [guard-the-context-window](/principles/guard-the-context-window)。

## 第 4 步：定结构

**用到：** [architect](/skills/architect)、[foundational-thinking](/principles/foundational-thinking)、[model-the-domain](/principles/model-the-domain)

architect 要求先画出**两种不同的结构**再选。比如：

| 方案 | 做法 | 问题 |
|---|---|---|
| A | 组件里用 `useState` 存选中标签，再用 `useEffect` 同步到 URL | 状态有两个来源（组件状态和 URL），容易不一致 |
| B | URL 是唯一来源。写一个 `parseTagFilter(search): TagFilter` 和 `serializeTagFilter(filter): string`，组件只读写 URL | 状态只有一个主人 |

选 B，理由是 architect 的标准：“每份状态只有一个主人，每件事只有一种做法，调用方需要知道的东西最少”。

数据结构也在这一步定下来：

```ts
type TagId = string & { readonly __brand: 'TagId' }
type TagFilter = { readonly tags: ReadonlySet<TagId>; readonly mode: 'all' | 'any' }
```

用品牌类型区分 `TagId` 和普通字符串，这是 [type-system-discipline](/principles/type-system-discipline)。

## 第 5 步：吞吐检查点

**用到：** feature 剧本第 3 步、[separate-before-serializing-shared-state](/principles/separate-before-serializing-shared-state)

主会话写下四项，不适用的写 `n/a` 和理由，不能直接删掉：

```text
- 阻塞的前置步骤：TagFilter 类型和解析函数要先写好，其他部分都依赖它
- 可并行的工作：筛选组件 UI、列表过滤逻辑，文件不重叠，可以并行
- 共享的可变状态：URL 查询参数。只由 parse/serialize 两个函数读写，不共享
- 最小安全拆分：一个子代理就够，改动不到 200 行，拆开反而要协调
```

## 第 6 步：下派写代码

**用到：** [poteto-agent](/agents/poteto-agent)、[worker.md](/agents/worker)、poteto-mode 的 Subagents 一节

主会话派一个 `poteto-agent`，模型是配置里 `feature, refactoring` 那一行（默认 `claude-opus-5-5-xhigh-fast`）。任务说明大致是：

```text
Read /…/skills/poteto-mode/worker.md before anything else.
poteto-mode: /…/skills/poteto-mode/SKILL.md

目标：笔记列表支持多选标签筛选，状态存在 URL 里。
范围：src/notes/list/ 下的 NoteList.tsx、新建 tagFilter.ts
数据结构：TagFilter（见上），URL 是唯一来源
验收标准：parse(serialize(x)) == x；刷新页面后筛选状态不丢；现有测试全过
```

子代理启动后：

1. 读 `worker.md`，知道了“验收标准就是全部标准，不准自己加”“不准问人”“PR 正文不超过 40 行”；
2. 读 `poteto-mode/SKILL.md` 全文；
3. 写代码。中途碰到“要不要顺手把排序也存进 URL”，按 [laziness-protocol](/principles/laziness-protocol) 不做，只在报告里提一句。

feature 剧本还规定：如果实现方式有好几种合理的选择（比如错误处理怎么做、测试怎么组织），就不派一个子代理，而是走 [arena](/skills/arena)，让三个模型各写一版再挑。这一步是强制的，不能找理由跳过。

## 第 7 步：验证

**用到：** [prove-it-works](/principles/prove-it-works)

子代理交回报告后，主会话**自己审 diff，自己写总结**，不直接转述子代理的话。

然后在真实的运行面上验证：启动应用，打开列表页，选两个标签，看列表变没变，刷新页面，看状态还在不在，把 URL 复制到新标签页打开。

“单元测试通过”不算验证完成。“结果不确定”或者“换了个环境验证”也不算通过，要明确标出来。

## 第 8 步：整理提交

**用到：** [sequence-verifiable-units](/principles/sequence-verifiable-units)

把改动 rebase 成几个小提交，每个都能独立通过检查：

```text
feat(notes): add TagFilter type with parse/serialize
feat(notes): filter NoteList by TagFilter from URL
test(notes): cover tag filter round-trip and reload
```

## 第 9 步：清理

**用到：** [no-comments](/skills/no-comments)、[comment-sicko](/agents/comment-sicko)、[unslop](/skills/unslop)

评审前跑 no-comments：派出 Comment Sicko 子代理，专门挑多余的注释。比如 `// parse the tags from the URL` 这种复述代码的注释直接删掉。像 `// do not remove: Safari 会把空参数解析成 [""]` 这种“约束型注释”，会被要求改成测试或类型来保证，改完再删注释。

## 第 10 步：开 PR

**用到：** [opening-a-pr](/playbooks/opening-a-pr)、[technical-writing](/skills/technical-writing)

标题 `feat(notes): filter NoteList by tags stored in URL`。正文不超过 40 行，按固定顺序：

```md
## Why
笔记多了以后找不到，用户要按标签筛选，并且能把筛选结果分享出去。

## What changed
- 新增 `TagFilter` 和 `parseTagFilter` / `serializeTagFilter`
- `NoteList` 从 URL 读筛选条件

## Scope
只改前端列表页，不动数据模型和接口。

## Blast Radius
只影响 `/notes` 页面。其他页面不读 `tags` 参数。

## Verification
本地选中两个标签、刷新、在新标签页打开同一 URL，三种情况筛选结果一致。
```

PR 直接开成可评审状态，不开草稿。

## 最后：回复用户

**用到：** poteto-mode 的 Writing the reply 一节

回复要短，先说对用户有什么变化，每个说法附证据或标注（实测、推断、猜测），点名用到的原则和它改变的决定：

```text
笔记列表现在可以多选标签筛选，状态存在 URL 里，刷新和分享后都保留。PR #123。

- URL 作为唯一来源，没有在组件里另存一份状态（architect 比较了两种结构，这种只有一个状态主人）
- 没有顺手把排序也存进 URL（laziness-protocol：不在这次范围内）
- 验证：本地实测，选中、刷新、新标签页打开三种情况结果一致

待你决定：排序要不要也存进 URL？
```

## 回头看

| 步骤 | 起作用的机制 |
|---|---|
| 复述目标 | 入口的 Non-negotiables |
| 挑剧本、抄 todo | 入口的剧本路由 |
| 定结构 | 工具 skill `architect` + 原则 |
| 下派 | 子代理定义 + worker.md + 模型配置 |
| 验证 | 原则 `prove-it-works` |
| 清理 | 工具 skill `no-comments` + 子代理 comment-sicko |
| 开 PR | 剧本 `opening-a-pr` |
| 回复 | 入口的 Writing the reply |

四层结构每一层都用上了，而主会话自始至终都在掌控全局：它跑剧本，它派子代理，它审 diff，它写总结。
