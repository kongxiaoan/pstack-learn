---
title: 验证与上线
---

# 验证结果，开 PR <Badge type="info" text="Verify the result and open a PR" />

> 指南第 6 章：怎么让代理拿出真凭实据证明改动有效，然后开 PR，一路推到合入。

## 导读

这是整套指南里最长、也最关键的一章。前面几章教你把活交出去，这一章教你怎么验收。作者的判断很直接：验证是代理工作里最慢的一步，因为它通常要等人；让代理自己能验证，你就不再是瓶颈。

本章按从小到大的顺序铺开：

1. **写明完成条件**：在第一条提示词里就给出能跑的检查，并按改动类型（CLI、UI、解析器、性能、存储）选检查方式。
2. **审核数字**：用 [`/benchmark-checklist`](/skills/benchmark-checklist) 的七个问题过一遍性能数字，防止热缓存、debug 构建之类的假加速。
3. **给项目造验证工具**：[`/create-verification-skill`](/skills/create-verification-skill) 生成一个能驱动你应用的项目级 skill，[`/maintain-verification-skill`](/skills/maintain-verification-skill) 每天体检它。
4. **形式化验证**：测试很少走到的并发、乱序路径，交给 [`/create-formal-verification-skill`](/skills/create-formal-verification-skill)（默认 TLA+），再用 [`/statechart`](/skills/statechart) 画成产品和设计能看懂的状态图。
5. **开 PR、盯 PR、合入**：[Opening a PR](/playbooks/opening-a-pr)、[Babysit](/playbooks/babysit)、[Shipping](/playbooks/shipping) 三个剧本接力。注意 Babysit 只推到可合入，从不合并；Shipping 只合入从底部开始连续验证过的那一段。

读完你应该会：写出带可检查完成条件的提示词；判断一个“加速 40%”能不能信；为自己的项目生成并维护验证 skill；知道 PR 从开出到合入之间哪些步骤可以交给代理。

和本章关系最近的原则是 [Prove It Works](/principles/prove-it-works) 和 [Explain the Number](/principles/explain-the-number)。

## 中文译文

“能编译”不算证据。[Prove It Works 原则](/principles/prove-it-works)要求代理在报告成功之前检查真实产物，而你的任务是让“真实产物”能被检查。本页讲这几件事：写明完成条件，审核测出来的数字，为你的应用生成验证 skill，对测试很少覆盖到的性质做形式化验证，开 PR，以及把 PR 一路推到合入。

验证是大多数代理工作里最慢的一步，因为这一步通常要等人。让代理自己能做验证，你就不再是瓶颈。跳过这一步，跑再多代理也只会给你更多没检查过的活要审。

![一架原型飞机在真实的测试航线上飞行，她拿秒表计时，机器人们在一旁录像、对着清单检查；终端显示 verify: pass, evidence: captured。](./images/verification.jpg)

### 先写明完成条件 {#state-the-finish-condition-up-front}

在第一条提示词里就写清楚怎样算完成，用什么措辞都行：

```text
/poteto-mode add json output to this command. text output stays byte-identical, the json parses, both run against the sample project. show me the evidence.
```

现在代理手里有三项能跑的检查，而不是一种要去揣摩的感觉。回复回来时，应该带着确切的命令和输出。如果某项检查跑不了，好的回复会写“inconclusive”（无法定论）。一个信心满满却没有证据的回复，是危险信号。

按改动类型选检查方式：

- CLI 改动就跑真实的命令。
- UI 改动就在运行中的应用里把改过的流程走一遍。如果必须和参考图逐像素一致，[Visual parity 剧本](/playbooks/visual-parity)会把截图和冻结的基线做 diff，而不是靠肉眼判断。
- 解析器或迁移就重放一份保存下来的输入。
- 性能改动就对比改动前后的 profile。
- 存储改动就把写进去的值读回来。

要求把证明做成你自己能检查的产物：先失败、后通过的测试，改动前后的录屏，trace，截图。如果修复已经合入，要求在 main 上再做一遍同样的检查。产物胜过一个听起来合理的解释，因为你可以直接质疑它，不用把整个过程重跑一遍。

对于一个你不太放心的小 diff，[`/blast-radius`](/skills/blast-radius) 会找出它可能在别处弄坏什么。它找出那个让改动安全的关键事实，并通过跑代码来证明这个事实，而不是靠论证。

### 用 `/benchmark-checklist` 审核测出来的数字 {#vet-a-measured-number-with-benchmark-checklist}

前后对比的数字，是最容易无意中弄错的证据。缓存是热的，一边用了 debug 构建，或者有些工作根本没在计时区间里运行，每一种都能造出一个看着很可信的加速。在你报告这个数字、或者根据它做决定之前，敲：

```text
/benchmark-checklist vet the export speedup before it goes in the pr
```

[`/benchmark-checklist`](/skills/benchmark-checklist) 会问七个问题，每个都要拿一次实际运行的证据来回答：

1. 是什么限制了这个数字？为什么它不是现在的两倍？
2. 每一边都按生产环境的调优方式跑了吗？
3. 结果有没有突破物理极限，比如磁盘带宽或核数？
4. 有没有哪里报错，或者返回了错误的输出？
5. 交替多跑几次能复现吗？有没有中位数和范围？
6. 端到端看，在用户真正等待的那条路径上，它有意义吗？
7. 这些工作真的发生在计时区间里吗？

结论只有四种：更快、更慢、没有可测量的差异、无法定论，并附上运行次数、范围和限制因素（limiter）。如果说不出限制因素，或者有一边没调优就跑了，结论就是无法定论。`/poteto-mode` 已经在 Perf issue 和 Hillclimb 剧本里跑这份清单，所以你自己敲它的场景是：你在这两个剧本之外测了什么东西，或者别人的数字好得可疑。它是 [Explain the Number 原则](/principles/explain-the-number)的可执行版本。

### 为项目创建验证 skill {#create-a-project-verification-skill}

上面 UI 那一条里藏着一个实际要求：代理需要一个能用脚本驱动你应用的办法。如果你的项目已经有了，很好。如果没有，跑：

```text
/create-verification-skill
```

[`/create-verification-skill`](/skills/create-verification-skill) 访谈的是仓库，不是你。它会弄清楚：用户会接触到哪些东西，应用在本地怎么启动，能用什么来驱动它（优先用已有的驱动框架，没有的话用浏览器加 CDP、PTY 或者直接发 HTTP），什么证据能证明行为，以及能不能同时跑两个实例。只有代码回答不了的问题，它才来问你。

它会写出 `.cursor/skills/verify-<app>/`。这是给代理看的说明，包含明确的 Launch、Doctor、Drive、Evidence、Cleanup 几节；如果附带了脚本，还有一节 Helpers。另外在 `features/` 下有一份功能地图（feature map），索引应用有哪些功能，以及什么结果能证明每个功能正常。这个 skill 自带一个[功能地图的完整示例](https://github.com/cursor/plugins/tree/main/pstack/skills/create-verification-skill/references/feature-map-example)：一个 README 做索引，每个功能一个文件，每个文件都用规定的四个 H2 标题。交付之前，生成器会把这个 skill 端到端跑一遍：启动，doctor 检查，驱动一个功能，采集证据，清理，然后确认证据在清理之后还在。如果这一遍没通过，别用它的产出。

从此以后，“在应用里验证一下”就成了任何代理在这个仓库里都能执行的一步，不需要先来回沟通怎么搭环境。想要某种特定形式的证明时，在提示词里点它的名：

```text
/poteto-mode build the bulk-archive action. use /verify-<app> to verify your changes and show me a video and screenshots as proof.
```

```text
/poteto-mode repro this with /verify-<app>. if it repros on main, fix it and show me a video as proof.
```

验证 skill 能用之后，[`/swarm`](/skills/swarm) 可以按功能地图的条目把一次完整检查拆开，再汇总结果。一群验证者还能在足够大的样本上确认一个性能提升，或者在 PR 上线之前对应用做 fuzz，找回归。

把验证 skill 当成基础设施，不要当成一次性的东西。把它提交进仓库，让团队里每个人、每个代理都用同一种方式驱动应用。然后[造杠杆](/principles/build-the-lever)。如果代理老是写一次性脚本去点应用，就让它做一个小的控制 CLI，由 skill 来调用。这样代理花的 token 更少，每次运行也都能重复。代理用得顺手的 CLI 有这些特点：

- 命令少而可组合，每个都干实事，而不是一堆很薄的命令。
- 凡是有破坏性的操作，都有 `--dry-run` 选项。
- 用子命令逐层展开功能，而不是一次全摆出来。
- 报错信息直接说该怎么做。
- 详尽的 `--help` 文本。
- 机器可读的输出，比如 JSON。

顺手把开发环境也弄成可重复的：预置数据、测试用户，以及一条每次都以相同方式拉起环境的命令。

### 让验证 skill 保持可信 {#keep-the-verification-skill-honest}

应用会变，功能地图会过时。每天至少跑一次下面这条，最好用定时自动化来跑，这样谁都不用记着：

```text
/maintain-verification-skill
```

[`/maintain-verification-skill`](/skills/maintain-verification-skill) 会审计生成出来的那个 skill：先给每个功能并行派一个只读的源码阅读者，再做一次实际运行，把地图上的每个功能都驱动一遍。结果一定是三种之一。`clean` 表示全覆盖，没有要提交的东西。`changed` 表示一个 PR，里面是经过证明的修正，只改验证 skill 自己的目录。`blocked` 会说明卡在哪里。它从不改产品代码。如果实际运行发现了产品回归，它会报告这个回归，而不是改文档把它盖过去。

### 用形式化验证 skill 证明一个性质 {#prove-a-property-with-a-formal-verification-skill}

验证 skill 证明的是你驱动过的路径。有些 bug 藏在没人驱动的路径上：两次重试重叠了，锁在写到一半时过期了，状态变更乱序到达。测试很少走到这些情况。如果某段代码出这种 bug 代价很大，跑：

```text
/create-formal-verification-skill
```

[`/create-formal-verification-skill`](/skills/create-formal-verification-skill) 会从代码里挑目标：代码做出的某个承诺，一旦被打破会伤到用户，而打破它的情况测试又很少走到。它挑分量最重的目标，不挑最容易验证的。想从某个区域或某个 bug 开始，就直接点名：

```text
/create-formal-verification-skill the job lease and retry logic. a job must never run twice at once.
```

问题决定工具。要问“事件会不会以糟糕的顺序发生”，适合用模型检查器（model checker）去查设计的一个小模型，不管什么语言，默认都用 TLA+。要问“代码是否对所有输入都正确”，适合用直接在代码上运行的验证器。如果你的语言没有能用的验证器，代理会直说，然后用生成的输入去测真实代码，而不是给函数手写一个模型。一个必须在任意规模下都成立的性质，可能需要一份证明。代理会告诉你它选了哪个工具，以及为什么。

它只验证一个性质，并且会在一个故意改坏的代码变体上让你看到这个性质失败，因为一个你从没见过失败的检查，什么也证明不了。如果当前代码已经违反了这个性质，你会拿到反例：一串简短的步骤，用的是你代码里的说法。性质保持原来的表述，所以发现的问题仍然算数。除非你要求，否则产品代码不会改。

它会写一个项目本地的 skill，告诉下一个代理三件事：某次改动有没有碰到被验证的代码，怎么用一条命令跑检查，怎么区分真 bug 和建模错误。交付之前，生成器会在一个故意破坏该性质的临时改动上照着这个 skill 走一遍，检查必须能抓到它。交接时会写清：验证了什么，用的什么工具、在什么边界（bounds）内，检查发现了什么，以及哪些没有覆盖。通过只说明模型或边界之内没问题，不说明整个系统没问题。

这个 skill 还会记录每项检查覆盖哪些代码，以及检查最后一次和代码对上时的提交。绕开这个 skill 的合并和重构，可能让检查继续通过，但它描述的代码已经不在了。遇到这种情况之后，跑 [`/maintain-formal-verification-skill`](/skills/maintain-formal-verification-skill)。它会根据代码更新验证，重新运行，证明每项更新后的检查仍然能失败，并告诉你每个失败是验证跑偏了，还是代码里有 bug。

### 用状态图展示行为 {#show-the-behavior-as-a-statechart}

一个用模型术语写的反例能说服你。但负责这个行为的 PM 或设计师，需要用他们自己的话看懂它。跑：

```text
/statechart what the user sees when they edit a note offline
```

[`/statechart`](/skills/statechart) 会画一张 Mermaid 状态图，展示用户看到的东西。这张图由 TLA+ 模型生成，所以图和被检查的模型不会对不上。读者的规则（“离线时永远不会看到 Synced”）会变成不变式。图上会标出每个违反规则的状态，报告会用读者的话给出到达这个状态的最短路径。交付之前，代理会在真实代码里复现每条 bug 路径，这样建模错误就不会被当成 bug 交到读者手里。它还能把 Lean 4 证明编译成引理依赖流程图和证明树，标出没证明的缺口、失败的步骤、原生代码（native code）和自定义公理。

### 开 PR {#open-the-pr}

```text
/poteto-mode open the pr. small ordered commits, evidence in the description.
```

[Opening a PR 剧本](/playbooks/opening-a-pr)在 worktree 里工作：把改动 rebase 成一组小的、能单独合入的提交，清理 diff，用一份一分钟读完的简报做 PR 正文，然后以 ready 状态（非草稿）开出 PR。分成一串叠起来的后续 PR，胜过一个越长越大的分支。

### 用 Babysit 把 PR 推到可合入 {#drive-the-pr-to-merge-ready-with-babysit}

PR 一开，阻碍就开始堆积。检查失败，评审留言，主干往前走。把这些来回折腾交给 [Babysit 剧本](/playbooks/babysit)（盯 PR）：

```text
/poteto-mode babysit this pr. get it green.
```

Babysit 会盯着 PR（在 GitHub 上用自带的监视器，Origin CLI 可用时就用 Origin CLI），按顺序处理阻碍：先冲突，再评审讨论，最后 CI。它从不 rebase，也从不 force-push。遇到冲突或者基线过旧，它会把需要 rebase 的分支交回给你。它处理评论时持怀疑态度，因为人和机器人提的意见里，真问题和噪音混在同一个列表里。真问题会得到修复，噪音会被驳回，并在讨论里贴出反证。如果你只想看状态，问得小一点，Babysit 会直接回答，不启动循环：

```text
/poteto-mode check on pr 123. anything outstanding?
```

Babysit 停在可合入。即使全部变绿，它也从不合并，因为合并是另一个决定。

### 用 Shipping 合入 PR 栈 {#land-the-stack-with-shipping}

变绿不等于安全。准备合入时，直说：

```text
/poteto-mode land the stack.
```

[Shipping 剧本](/playbooks/shipping)在启用任何合并（arm）之前，先逐个独立验证每个 PR。每个 PR 由一个新代理在实际运行中证明行为，评判改动的代理永远不是写改动的那个。然后 Shipping 只合入从底部开始、连续验证过的那一段，一次一个 PR，默认通过 GitHub，Origin 的 CLI 可用时就走 Origin，并报告第一个让链条断开的 PR。一个验证过的 PR 如果压在一个没验证的 PR 上面，就得等，因为合并它会把下面那个缺口一起带进去。

下一章：[睡觉时让工作继续跑](/guide/07-overnight)。

## 英文原文

::: details 展开英文原文（docs/guide/06-verify-and-ship.md）
<<< @/upstream/docs/guide/06-verify-and-ship.md{md}
:::
