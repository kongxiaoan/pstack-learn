---
title: 配方与常见坑
---

# 实用配方与常见坑 <Badge type="info" text="Recipes and pitfalls" />

> 指南第 10 章，也是最后一章：一组可以直接照抄的提示词，加上一份几乎每个人都会踩一次的坑。

## 导读

这一章是整套指南的速查页。前九章讲的东西，在这里压缩成二十来条现成的提示词，每条后面一两句话说明它为什么这么写。最后是 14 条常见坑。

几点阅读建议：

- 提示词故意写得很随意，大多全小写、不太讲究语法。作者的意思是：实际敲的时候就是这样，skill 能读懂。抄的时候把路径和完成条件换成你自己的。
- 每条提示词的“讲究”往往在一个限定语上，比如 "repro first"、"if there's a cheap test path"、"don't change anything yet"。读的时候留意这些词在防什么。
- “常见坑”那一节可以当成检查清单。尤其是第一条：别在提示词里罗列 skill，说目标和约束就行，顺序交给剧本。

读完你应该会：遇到常见场景时直接拿一条提示词改改就用；在提示词出问题之前，认出自己正在踩哪个坑。

## 中文译文

先是值得照抄的提示词，然后是每个人都会犯一次的错误。把路径和完成条件换成你自己的。这些配方故意写得很随意。实际敲的时候就是这样写的，skill 也能读懂意图。

![她在尝一道做好的菜，机器人们照着菜谱盒做饭，灶台上方钉着写有 /how、/tdd、/loop 的卡片。](./images/recipes.jpg)

### 弄懂一个陌生的子系统 {#understand-an-unfamiliar-subsystem}

```text
use /how first to understand how this initialization works. then use /why to figure out why it broke recently.
```

先看机制，再看历史。每个 skill 的报告都会说明它搜了哪些来源，这样你知道答案的依据是什么。

### 动代码之前，先复述一份杂乱的报告 {#restate-a-noisy-report-before-touching-code}

```text
/poteto-mode read this thread. restate the underlying issue in your own words, in plain english. don't change any code yet.
```

误读会在复述里暴露出来，这时纠正只要一条消息。在代理说出自己的理解之前，你的猜测先别说。`/in-your-own-words` 只要复述，不走剧本。

### 发出去之前先打磨提示词 {#sharpen-a-prompt-before-you-send-it}

```text
/sharpen write the onboarding doc for the new billing service.
```

代理会指出：一个专家会做哪些你没要求的事，他们会从什么原始材料入手，用什么方法和工具，以及一个能从外部确认结果正确的检查。它把你的提示词改写成要求这些东西的版本交回给你，自己不做这个任务。改写读着对了，再发出去。

### 先做原型再挑 {#prototype-before-you-pick}

```text
/poteto-mode prototype a few options for the settings layout. put them behind a switcher and send me screenshots of each.
```

你是从能跑的东西里挑，而不是从描述里挑。代理一路上会自己解答布局和时序方面的问题。

### 把定下来的设计变成计划 {#turn-a-settled-design-into-a-plan}

```text
/poteto-mode turn this design into a plan. small verifiable PRs, each with its own proof.
```

设计定下来之后才这么问。计划本身就是交付物，它会写明由哪个剧本来执行。

### 听听别人对设计的意见 {#get-a-second-opinion-on-a-design}

```text
ask /arena for a second opinion on this thread and our approach
```

你现在的设计会成为几个候选之一，综合结论会告诉你：评审组找到了更好的方案，还是确认了你原来的方案。跟一个回头改代价很高的设计比，这点开销不算什么。

### 并行检查互相独立的切片 {#check-independent-slices-in-parallel}

```text
/swarm check every package under packages/ against its check.sh. one worker per package. one report.
```

每个 worker 负责一个包。父代理等所有切片都完成，返回一份 `PASS`、`ISSUES` 或 `BLOCKED` 报告，而不是一堆 worker 的原始输出。

### 带着怀疑审一个分支 {#review-a-branch-skeptically}

```text
/interrogate the whole branch, but skeptically. don't change anything yet. no nitpicks unless it's an actual bug or regression in behavior.
```

这些限定语都在起作用。"don't change anything yet" 让它保持只读，不挑小毛病的规则事先滤掉噪音，所以经过验证的发现值得你花时间看。

### 通过一个失败的测试修 bug {#fix-a-bug-through-a-failing-test}

```text
/poteto-mode repro the duplicate write first. if there's a cheap test path, /tdd it. then fix and rerun.
```

"if there's a cheap test path" 这句很关键。靠脆弱的 mock 硬塞一个测试，证明的东西不如跑真实命令多，而剧本允许直说这一点。

### 复现并修复一份报告，附上证明 {#repro-and-fix-a-report-with-proof}

```text
/poteto-mode repro this with /verify-<app>. if it repros on main, fix it and show me a video as proof.
```

"if it repros on main" 让这次运行在 bug 已经不存在时可以提前结束。录屏让你在读 diff 之前就能检查修复。

### 证明一个测试很少走到的性质 {#prove-a-property-tests-rarely-reach}

```text
/create-formal-verification-skill the retry queue. a message must never be delivered twice.
```

你会得到三样东西：一个在写明的范围内、对所有情况都检查过的性质；如果代码已经违反了它，一个用你代码里的说法描述的反例；以及一个项目 skill，以后这段代码有任何改动，下一个代理都会跑它。

### 发数字之前先审一遍 {#vet-a-number-before-you-post-it}

```text
/benchmark-checklist vet this 40% speedup before it goes in the pr description
```

你会得到更快、更慢、没有可测量的差异或无法定论四者之一，并附上运行次数、范围，以及是什么限制了这个数字。

### 别再纠正同一个错误 {#stop-correcting-the-same-mistake}

```text
/correct agents keep adding new config flags without registering them in the schema
```

修复会以架构、类型、lint 或测试的形式落进仓库，下一个代理就没法再犯这个错。

### 只问怎么做，不开工 {#ask-how-without-starting-the-work}

```text
/poteto-help how do i get poteto-mode to stay on every turn?
```

你会得到一个回答、一条可以发送的提示词，以及来源链接。在你发出那条提示词之前，什么都不会运行。

### 你不在时让运行保持诚实 {#keep-a-run-honest-while-youre-away}

```text
im going to bed, keep going autonomously until every fixture passes. do not stop. keep a decision log i can audit in the morning.
```

完整的契约在[过夜那一章](/guide/07-overnight)。如果任务和完成条件已经在对话里了，这个简短版本就够用。

### 把跑偏的运行拉回来 {#redirect-a-drifting-run}

纠偏的提示词只要一行：

```text
i said the goal is to repro. i did not ask for a fix yet.
```

```text
apply prove it works. show me the real output, not the build log.
```

```text
/unslop that, no emdashes
```

你很少需要更多字。你需要的是对的名字，而[原则那一章](/guide/08-principles)就是这套词汇。

### 让回复说人话 {#get-the-reply-in-plain-words}

```text
/bro
```

这就是整条提示词。[`/bro`](/skills/bro) 会把上一条消息用人跟人说话的方式重说一遍，不带术语，更短。当一条回复技术上面面俱到，你却还是不知道它说了什么时，用它。

### 追上一个你放着没管的对话 {#catch-up-on-a-chat-you-left-running}

```text
/ketchup
```

[`/ketchup`](/skills/ketchup) 用大白话告诉你自你上一条消息以来变了什么，然后列出每个等你拍板的事，附上它的推荐、证据和风险。它汇报的时候什么都不改。

想看视频版的进度，就跑 [`/ketchup-video`](/skills/ketchup-video)。它用一段带字幕的幻灯片短视频展示发生了什么，并在视频下面用文字列出等你拍板的事。

### 常见坑 {#the-pitfalls}

- **在提示词里罗列 skill。** "use /architect then /arena then /interrogate" 会打乱剧本已经排好的步骤顺序。说目标和约束就行。只有要覆盖某个默认行为时，才点 skill 的名。
- **模糊的完成条件。** "make it better" 让 `/loop` 无从检查。给一个能判定通过或失败的命令或产物。
- **一上来就说你对原因的猜测。** 你指哪里，代理就去哪里搜。先让它复述问题，再说你的直觉。
- **直接采用第一个设计。** 只试一次，就会锁死在模型想到的第一个形状上。要原型，或者用 `/architect`，凭证据挑。
- **反复打磨一份抽象的计划。** 对一份背后没有代码的计划做对抗式评审，会编出永远不会发生的风险。先用原型把开放问题定下来，再去评审造出来的东西。
- **多个并行代理挤在一个 worktree 里。** 它们会互相覆盖，谁也说不清哪个代理改了什么。把它们作为云端代理来跑，或者说 "own worktree per attempt"。
- **还没信任循环就开始循环。** 一个验证不了自己工作的循环，只会让没检查过的活来得更快。先把验证 skill 跑通。
- **相信一个没审过的数字。** 热缓存或者被跳过的代码路径，都能伪造出加速。数字发到任何地方之前，先跑 `/benchmark-checklist`。
- **手工反复纠正同一个错误。** 在对话里纠正，只帮得了这一次运行。`/correct` 修的是仓库，以后的运行都不会再犯。
- **拿 `/arena` 求覆盖面。** `/arena` 把同一份设计或代码任务说明重复做几遍，然后挑一个底子，把其他方案里最好的部分嫁接上去。`/swarm` 把工作切成若干片，或者按声明好的竞速分支（race arms）分开跑，最后汇总成一份报告。
- **每条评审意见都照单全收。** 机器人和人提的意见里，真问题和噪音混在同一个列表里。`/interrogate` 只保留重跑能证实的发现，并列出它丢掉了哪些、为什么丢；两边你都可以推翻它的判断。
- **把 `auto` 当成模型标识。** `auto` 和 `inherit-parent` 的意思是“省略 model 字段，让子代理继承父对话的模型”。各个角色在[配置](/guide/01-setup)那一章里讲了。
- **构建一绿就报告成功。** 构建只能证明能编译。要真实的命令、流程、存下来的值或 profile，并且要求回复里带着证据。
- **徒手写 `SKILL.md`。** 走 [Authoring or modifying a skill 剧本](/playbooks/authoring-a-skill)，让校验和评审都能发生。

指南到这里就结束了。如果你是跳着读过来的，回到[配置](/guide/01-setup)那一章，跑一个真实任务。习惯是用出来的，不是读出来的。

回到[指南目录](/guide/)。

## 英文原文

::: details 展开英文原文（docs/guide/10-recipes-and-pitfalls.md）
<<< @/upstream/docs/guide/10-recipes-and-pitfalls.md{md}
:::
