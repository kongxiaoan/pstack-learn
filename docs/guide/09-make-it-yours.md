---
title: 改成你自己的
---

# 改成你自己的 <Badge type="info" text="Make it yours" />

> 指南第 9 章：poteto-mode 是作者一个人的风格。本章讲怎么生成你自己的模式，怎么把反复出现的错误修进仓库，以及怎么测试一次 skill 改动。

## 导读

前八章是在用别人调好的工具。这一章讲怎么把这套东西变成你自己的。作者的建议是从小处开始：第一天不需要很多 skill，甚至不需要整个插件；同一个失败出现两次，再加一个 skill 或一项检查。

本章涉及的工具按用途分成几组：

- **生成个人模式**：[`/automate-me`](/skills/automate-me) 从你的历史对话里挖出你的习惯，起草一个 `<your-name>-mode` skill，以 PR 的形式交给你审。
- **从经验里学**：[`/reflect`](/skills/reflect) 从一次会话里提炼教训、改 skill；[`/correct`](/skills/correct) 从历史提交里找反复出现的错误类别，把修复落到仓库里（架构 > 类型/lint > 测试 > 文档，人工评审不在列）；[`/no-prose`](/skills/no-prose) 自上而下删掉给代理看、但没有作用的文字。
- **写新 skill**：走 [Authoring or modifying a skill](/playbooks/authoring-a-skill) 剧本，不要徒手写；文档类写作用 [`/technical-writing`](/skills/technical-writing)。
- **测试 skill 改动**：[Eval](/playbooks/eval) 剧本做盲测，核心是防“观察者效应”：候选代理不知道自己在被评测。

读完你应该会：区分 `/reflect`、`/correct`、`/no-prose` 各管什么；知道一次 skill 改动为什么要盲测、怎么让代理去做；避免在任务中途顺手改 skill 这个坑。

## 中文译文

poteto-mode 是一个人的风格。它底下的剧本、路由和模型角色，换成你的风格一样好用。本页讲这几件事：生成你个人的模式，记录一次会话的教训，修好仓库让代理别再重复犯错，精简给代理看的文字，编写一个专注的 skill，以及在信任一次 skill 改动之前先测试它。

从比你想的更小的规模开始。第一天不需要很多 skill，甚至不需要整个插件。平平常常地写提示词，看代理在哪里失败；同一个失败出现两次，再加一个 skill 或一项检查。

### 用 `/automate-me` 生成你自己的模式 {#generate-your-own-mode-with-automate-me}

```text
/automate-me
```

你不用描述自己的风格，因为 [`/automate-me`](/skills/automate-me) 会从你的历史记录里读出来。它挖掘你在当前工作区里最近的对话记录，找出反复出现的偏好，涵盖你喜欢的回复方式、下派方式、验证方式，以及代码、文字和流程上的偏好，然后问你哪些模式真的是你。它通过 Cursor 内置的 `create-skill` 流程起草 `.cursor/skills/<your-name>-mode/SKILL.md`，用 [`/unslop`](/skills/unslop) 把草稿过一遍，再从一个 worktree 开 PR，让你像审其他改动一样审它。

习惯变了，就再跑一次：

```text
/automate-me update my mode skill with everything since its last edit
```

更新模式只挖掘这个 skill 上次修改之后的历史。你没推翻过的规则保留，有了新证据的规则修订，只有出现新模式时才新增小节。

### 用 `/reflect` 记下一次会话的教训 {#capture-a-sessions-lessons-with-reflect}

一个任务让你学到了东西，在它刚结束时跑：

```text
/reflect that took way too long. capture what we learned so the next run doesn't repeat it.
```

[`/reflect`](/skills/reflect) 读对话记录，只留下会改变未来代理做法的教训，把提议分成 `Accepted`、`Rejected`、`Backlog` 三类。改任何 skill 之前，它都会等你批准。只有当一条提议会改变未来的某个决定时，才批准它。一次古怪的会话只是个例，不是规律。

### 用 `/correct` 修好环境 {#fix-the-environment-with-correct}

当你一次又一次为同一个错误纠正代理时，修复应该放进仓库，而不是放进你的下一条提示词。按牢靠程度给几种办法排个序：

1. 用架构或者更好的数据结构，让这个错误不可能发生。
2. 用类型拦住它，或者用一个报错信息里直接写出修法的 lint 或 CI 检查拦住它。
3. 用测试抓住它。
4. 写成文档或代理规则。代理跳过一条规则时，什么都不会失败，所以这一条排最后。

人工评审不在这份列表里。如果每个 PR 都要靠评审者去抓同一个错误，这本身就是这件事要解决的问题。[`/correct`](/skills/correct) 来干这个活：

```text
/correct agents keep calling the database client directly instead of going through the repository layer
```

它会读最近的提交、revert、评审意见，以及解释变通做法的注释，然后把错误归成类。一类错误要发生过两次才算数。它按出现频率从高到低修这些类，每类一个提交，用能奏效的最高一级办法，并证明每项新检查在一个真实的历史错误上会失败。它还会在代理指令文件里维护一张表，把每条规则和强制执行它的东西配成对，这样一条没有任何东西强制执行的规则，就会以“错误重复出现”的形式暴露出来。回复会列出每一类错误，附上证据、选用的级别，以及为什么更高一级的办法行不通。

不带参数运行，它会自己从历史里找出错误类别。`/reflect` 和 `/correct` 各管一摊。`/reflect` 根据一次会话改进 skill。`/correct` 改仓库，让一类错误不再回来。如果修法是一条新的边界，就和 `/architect` 搭配着用。[并行跑多个 Project](/guide/07-overnight#run-many-projects-in-parallel) 里有一条提示词，在整个仓库上把这两件事一起做了。

### 用 `/no-prose` 精简给代理看的文字 {#prune-agent-facing-prose-with-no-prose}

```text
/no-prose
```

[`/no-prose`](/skills/no-prose) 审计范围内那些非结构化的、给代理看的 markdown（`AGENTS.md`、`CLAUDE.md`、`.cursor/rules/**`、`.cursor/skills/**`，以及架构文档）。能机械强制执行的说法，它编码成代码、类型、lint 或测试；代码或已有检查已经强制执行了的说法，它直接删掉。如果还有文字留了下来，它会按照 [Eval 剧本](/playbooks/eval)做一次三组盲测消融实验（3-arm blinded ablation），删掉所有没达到事先登记的删减标准（pre-registered prune bar）的文字。

`/correct` 和 `/no-prose` 各管一摊。`/correct` 从反复出现的代理错误出发，把修复编码进去。`/no-prose` 自上而下审计已有的文档、规则和 skill，删掉没通过盲测消融的文字。

### 编写一个专注的 skill {#author-a-focused-skill}

当你已经清楚想固化下来的工作流是什么时：

```text
/poteto-mode write a skill for verifying database migrations in this repo
```

写 skill 会匹配到 [Authoring or modifying a skill 剧本](/playbooks/authoring-a-skill)。它会走 Cursor 内置的 `create-skill`，校验 frontmatter 和链接，再通过 Opening a PR 剧本把结果提交出去。给代理看的文字，标准比给人看的更高，因为一句没用的话，会变成未来某个代理照着执行的指令。让剧本来守住这个标准，别徒手写 `SKILL.md`。

有两种特殊情况有自己专门的生成器。一个要驱动你的应用并证明行为的 skill，是验证 skill，所以改用 [`/create-verification-skill`](/skills/create-verification-skill) 和 [`/maintain-verification-skill`](/skills/maintain-verification-skill)。一个用模型检查器、证明或其他验证器检查你代码某个性质的 skill，是形式化验证 skill，所以改用 [`/create-formal-verification-skill`](/skills/create-formal-verification-skill) 和 [`/maintain-formal-verification-skill`](/skills/maintain-formal-verification-skill)。这两种在[验证与上线](/guide/06-verify-and-ship#prove-a-property-with-a-formal-verification-skill)里都讲了。

### 用 `/technical-writing` 按标准写文档 {#write-docs-to-a-standard-with-technical-writing}

你交付的文字不只有 skill。文档、RFC、readme、PR 描述和提交说明，都可以用它：

```text
/technical-writing review the readme changes
```

[`/technical-writing`](/skills/technical-writing) 用的是一套分层的标准。它的目标是让一个累了的工程师第一遍就能读懂。它先判断文档属于哪种模式（教程、操作指南、参考、讲解），再逐句处理：谁做了什么，一句一个意思，没有能读出两种意思的地方。可以用它审你或代理刚写的东西，也可以在要文档时一开始就点它的名。

### 盲测一次 skill 改动 {#test-a-skill-change-blind}

一次 skill 编辑会影响以后的每一次会话，所以要把它当成实验来测。采用别人的 skill 也一样：在留下它之前，先确认它在你的工作上确实让代理变好了。

```text
/poteto-mode run the eval playbook on this skill change. same task for both variants, candidates stay blind.
```

当一个 skill 总是漏掉东西，而你清楚它应该怎么做时，在一个任务里同时改它、测它：

```text
/poteto-mode update the review skill so it flags missing migrations, and eval the change.
```

一开始就要求做评测，能让这次编辑保持诚实。根据一次糟糕会话写出的修复，往往会过拟合那次会话；改的次数多了，skill 就跑偏了。评测会在上线之前抓住这种跑偏。

[Eval 剧本](/playbooks/eval)围绕一种失败模式来设计：观察者效应。一个知道自己在被评测的代理，表现会不一样。所以候选代理拿到的是一个看起来很自然的任务，放在清理过的目录里，永远看不到 "eval" 或 "candidate" 这些词，也永远不知道彼此的存在。一个裁判在中性标签下给所有输出打分；“有没有顺着引用链读下去”（chain-following）这一项，是根据每个候选实际读了哪些文件来评分，而不是根据它自己声称读了什么。

接受结论之前，每份输出都自己读一遍。如果你不同意裁判，先怀疑评分标准，再怀疑你自己的判断。

### 用 `/make-bot-ui` 做一个机器人界面 {#build-a-bot-ui-with-make-bot-ui}

有一个只在特定场景下用得上的 skill，是给 Grok Bot 用户的。[`/make-bot-ui`](/skills/make-bot-ui) 会做一个小页面，页面上的按钮通过一个 webhook routine 唤醒机器人。比如，你可以在一个评审队列里左右滑动，每滑一次就让机器人处理那一项。你机器上运行的一个服务端保存着 webhook 的发送方密钥（sender key），所以密钥永远不会到达浏览器或对话里。这个 skill 还讲了怎么通过 Tailscale 把页面暴露出去。

**踩坑提醒：** 别因为一个 skill 表现不对，就在任务中途改它。在单独的 PR 里修它，让任务继续往前走。一个和功能开发缠在一起上线的 skill 改动，评审看不见，也没法评测。

下一章：[实用配方与常见坑](/guide/10-recipes-and-pitfalls)。

## 英文原文

::: details 展开英文原文（docs/guide/09-make-it-yours.md）
<<< @/upstream/docs/guide/09-make-it-yours.md{md}
:::
