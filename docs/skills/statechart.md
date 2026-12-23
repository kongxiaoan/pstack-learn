---
title: 状态图
---

# 状态图 <Badge type="info" text="statechart" />

> 用 TLC 检查一个 TLA+ 模型，或者检查一个 Lean 4 证明，再把结果画成 Mermaid 图。TLA+ 这边给出每条规则被打破的最短路径；Lean 4 这边给出引理依赖图、证明树，并标出未证明的缺口、失败的步骤、原生计算和自定义公理。输入 `/statechart` 使用。

## 导读

### 它解决什么问题

形式化验证的结果，通常只有写模型的人看得懂。TLC 吐出来的反例是一串变量赋值，Lean 报出来的是目标和假设。可真正需要看懂结果的，往往是对这个行为负责的人：产品经理、设计师、业务负责人。他们关心的是“用户离线编辑时会不会看到‘已同步’”，而不是 `\A s \in States: ...`。

statechart 做的是翻译：把模型检查或证明的结果，画成操作者（使用 pstack 的那个人）能直接看懂的图，用对方自己的说法，而不是变量名和动作名。

- **TLA+ 模式**：画一张状态图，状态和箭头都用操作者的说法命名。违反规则的状态用颜色标出来，并给出到达它的最短路径。
- **Lean 4 模式**：画一张引理依赖图和一棵证明树，标出哪里有 `sorry`、哪里失败、哪里用了没检查的原生计算或自定义公理。

关键的设计点在于：图是从**被检查过的模型**直接生成的，不是人另外画的。所以图和模型不会各说各话。

### 在 pstack 里的位置

- [`create-formal-verification-skill`](/skills/create-formal-verification-skill) 生成的验证 skill 如果用的是 TLA+，会要求后续 Agent 用 `/statechart` 读每一个结果：反例画成最短路径，通过的模型画成状态图。那边特意规定“只按名字引用 `/statechart`，不要抄它的命令和路径”，因为这些会随版本变。
- [官方指南第 6 页](/guide/06-verify-and-ship)把它放在“验证与上线”的流程里：模型检查器的反例说服了你，但要说服对这个行为负责的人，得把图拿给对方看。
- [`/poteto-help`](/skills/poteto-help) 的 skill 表里列了它。
- `disable-model-invocation: true`：只有用户输入 `/statechart` 才运行。
- 它自己不调用别的 skill。需要出图片时，按 `references/render.md` 用 Pele 渲染 SVG。

### 运作流程

**TLA+ 模式：**

1. 在仓库外的临时目录里，把操作者同意的每条规则写成 TLA+ 的 `INVARIANT`；`Next` 写成多个动作的析取，这样箭头才有名字。
2. 写一个 `--view` 模块，导出 `state(vars)`（决定图的形状：平铺、父子状态、并行区域）和 `step(action, from, to)`（给箭头起人话名字），可选 `group`、`colors`、`title`。
3. 运行 `scripts/statechart SPEC.tla --view view.mjs --out DIR`。命令跑 TLC，规则被打破就记下来、去掉这条再跑，直到没有规则被打破。
4. 得到 `chart.mmd`（Mermaid 状态图）、`report.md`（每条被打破的规则和最短路径）、`tlc.out`。
5. 控制图的复杂度：争取 20 条箭头以内，先合并状态标签，再隐藏不需要的步骤，但永远不隐藏 bug 路径上的状态。
6. 交接：每张图、它的 Mermaid 文本、重新生成的命令；每个 bug 一行；如果模型描述的是代码，把每条 bug 路径在真实代码上重放一遍，复现不了就先当作模型错了。

**Lean 4 模式：**

1. 运行 `scripts/statechart FILE.lean THEOREM --out DIR`，Lean 版本必须是 `v4.34.1`。
2. 得到 `lemmas.mmd`（引理依赖图）、`proof.mmd`（证明树）、`report.md`（审计结论、未证明路径、公理清单）、`facts.json`。
3. 可选的 `--view` 模块把引理名、分支名翻成人话，但编译器保证 view 不能藏掉任何有问题的节点，也不能把没证明的分支变成绿色。
4. 退出码就是结论：`0` 干净，`1` 有审计发现，`2` 用法或工具错误。

### scripts/ 目录：它到底做了什么

`scripts/` 是一个不小的 TypeScript 项目（约 70 个 `.ts` 文件、一个 1400 多行的 Lean 元程序、几百个测试夹具文件），零运行时依赖，直接用 Node 的类型剥离跑 `.ts`，不需要构建步骤。整体是一个经典的编译器结构：**前端**解析输入，转成**中间表示（IR）**，经过一系列**变换（passes）**，再由**后端**输出 Mermaid 和报告。TLA+ 和 Lean 各有一套。

```text
scripts/
  statechart          # POSIX sh 启动器：挑一个能直接跑 .ts 的运行时
  statechart.ts       # CLI 入口：解析参数、管理输出目录、起 worker 和 janitor
  worker.ts           # 真正干活的子进程：按模式调用 TLA+ 或 Lean 流水线
  janitor.ts          # 看门狗：父进程意外退出时杀掉 worker 进程组、删临时目录
  kill.ts             # 跨平台杀进程组（POSIX 用负 pid，Windows 用 taskkill /t）
  run.ts              # TLA+ 后端驱动：找到/安装 TLC，跑 SANY 和 TLC，收集结果
  pipeline.ts         # TLA+ 编译流水线：IR → passes → chart.mmd / report.md / tlc.out
  ir.ts               # TLA+ 的中间表示和常量（画图预算 500、重跑上限 100,000）
  frontends/          # 解析 .cfg、TLC 的 dot 图和消息、反例轨迹、TLA+ 值、view 模块
  passes/             # 可达性和最短 bug 路径、调用 view 打标签、并行区域、父状态提升、环检查
  backends/           # 输出 Mermaid、report.md、纯文本 tlc.out，以及生成给 TLC 的 .cfg
  lean/
    Extract.lean      # Lean 元程序：elaborate 目标文件，抽取引理、证明树、sorry、公理等事实
    run.ts            # 找 Lean 工具链、在 Lake 包里跑 lake setup-file、调用 lean --run Extract.lean
    toolchain.ts      # 固定支持的 Lean 发布版本
    ir.ts             # Lean 的中间表示（支持版本 v4.34.1、标准公理清单）
    pipeline.ts       # Lean 编译流水线：facts → 引理图 + 证明树 → lemmas.mmd / proof.mmd / report.md
    frontends/        # 读 facts.json、校验 view 模块
    passes/           # 收缩引理图、算可信等级、应用 view、裁剪到 60/40 个节点、构建/折叠证明树、打标记、一致性检查
    backends/         # 引理图、证明树、Mermaid 编码、报告
  test/
    *.test.ts         # node:test 测试，约 20 个文件
    corpus/           # 33 个 TLA+ 夹具：spec、cfg、view，以及录好的 TLC 输出和期望的 chart.mmd / report.md
    lean-corpus/      # 10 个 Lean 夹具：.lean、facts.json、期望的图和报告、期望的退出码
    java.ts           # 冒充 java 的脚本，用于录制或回放 TLC 输出
    ConfigOracle.java # 调 TLC 自己的配置解析器，和 frontends/config.ts 做差分测试
  package.json        # 只有一个 devDependency：fast-check（属性测试）
```

**一次 TLA+ 运行的过程：**

1. `statechart` 启动器检查 Node（22.18 到 22.x，或 23.6 以上）、Bun（1.1.5 以上）、Deno（2.0 以上），用第一个满足的运行时执行 `statechart.ts`；都没有就退出码 127。
2. `statechart.ts` 解析参数，按第一个参数是不是 `.lean` 结尾决定模式，确认 `--out` 是新的或空的目录，然后在目标目录旁边建一个临时暂存目录。它以独立进程组启动 `worker.ts`，给它一个私有的 `TMPDIR`，再起一个 `janitor.ts` 看门狗。worker 正常结束（退出 0 或 1）后，把暂存目录整个 `rename` 成 `--out`，所以输出要么完整出现，要么一个文件都没有。收到 `SIGINT`／`SIGTERM` 时杀掉整个进程组，什么都不写，退出 130 或 143。
3. `worker.ts` 校验 view 模块，调用 `run.ts` 的 `check()`。
4. `check()` 先找 TLC：有 `TLA2TOOLS` 环境变量就用它；否则用 `mise` 安装固定版本的 `tla2tools.jar`（v1.7.4，带 sha256 校验）和 `java@temurin-25`。然后用 SANY 把 spec 导出成 XML，读出变量、规则、属性。
5. 判定循环：以 `-workers 1 -fp 0 -lncheck final` 这组固定参数跑 TLC。某条规则被打破，就记下这次的输出，把它从配置里去掉再跑；第一次之后的重跑加上一个状态数上限（`ChartBound`，100,000 个不同状态）。
6. 如果状态总数不超过 500，再跑一次 `ChartRun`，用 `-dump dot,actionlabels` 导出完整的状态图，并在每个状态上打标记，标出它违反了哪些规则。超过 500 就只用反例拼出 bug 路径。
7. `pipeline.ts` 的 `compile()` 接手：`passes/reach.ts` 算可达性和最短 bug 路径，`passes/label.ts` 调用 view 的 `state()`、`step()` 给状态和箭头起名，`passes/regions.ts` 画并行区域。`passes/region-check.ts` 检查并行区域会不会“说谎”（把实际上不独立的变化画成互不相干），会的话退回父子状态的画法。最后 `backends/` 输出 `chart.mmd`、`report.md`、`tlc.out`。

**一次 Lean 运行的过程：** `lean/run.ts` 按 `LEAN_SYSROOT` → `PATH` → `mise` 的顺序找 `v4.34.1` 的 `lean` 和 `lake`；如果文件在 Lake 包里，先跑 `lake setup-file`；然后 `lean --run Extract.lean`，让这个 Lean 元程序 elaborate 目标文件，抽出引理依赖、证明树、`sorry` 位置、公理和诊断信息，写成 `facts.json`。`lean/pipeline.ts` 再把事实收缩成引理图、算出每个节点的可信等级、应用 view、裁剪到节点上限、构建并折叠证明树，过程中多次调用 `checkAxioms` 和 `checkTree` 做一致性校验（比如 view 隐藏节点后，公理集合必须仍然和 `Lean.collectAxioms` 一致），最后输出两张图和报告。

**怎么跑：**

```sh
# TLA+：第一次会用 mise 装 TLC 和 Java，需要联网
<skill dir>/scripts/statechart MediaPlayer.tla --view view.mjs --out /tmp/mp-chart

# Lean 4：文件要钉在 Lean v4.34.1，或者是没有 lean-toolchain 的单文件
<skill dir>/scripts/statechart Proof.lean MyNamespace.main_theorem --out /tmp/main-proof

# 跑测试（在 scripts/ 目录下）
npm install          # 只装 fast-check
npm test             # node --test test/*.test.ts
```

测试的设计很值得一看。大部分测试不需要 Java 或 Lean：`test/java.ts` 会冒充 `java`，回放 `test/corpus/` 里录好的 SANY 和 TLC 输出，所以 CI 上也能跑完整个 CLI。需要真实 TLC 的测试（`corpus.test.ts`、`differential.test.ts`、`config-fuzz.test.ts`）只在设置了 `TLA2TOOLS` 时运行，没设就跳过；设置 `STATECHART_UPDATE` 可以重新录制期望输出。Lean 那边同理：`lean-live.test.ts` 需要 `LEAN_SYSROOT`，其余测试用 `facts.json` 回放。`differential.test.ts` 和 `config-fuzz.test.ts` 用 fast-check 随机生成规格和配置，拿结果和“直接跑 TLC”对照，`ConfigOracle.java` 则直接调用 TLC 自己的配置解析器做对照。

### 一个例子

`test/corpus/MediaPlayer/` 是仓库里自带的一个夹具，正好可以当例子。场景：一个音乐播放器，播放状态（停止、缓冲、播放、暂停）和音量（正常、大声、静音）是两个独立的区域。产品经理提了一条规则：“没在放歌的时候，音量不能处于大声档。”

操作者输入：

```text
/statechart 播放器在停止状态下会不会是大声档
```

Agent 在临时目录里写好 `MediaPlayer.tla`，把这条规则写成 `INVARIANT LoudWhenStopped`，把“播放器最终会停下”写成 `PROPERTY EventuallyStops`。view 模块只有三行：

<<< @/upstream/skills/statechart/scripts/test/corpus/MediaPlayer/view.mjs{js}

`state()` 返回一个对象，所以画成两个并行区域；`step()` 把 `YouPressPlay` 这种动作名拆成 “you press play”。运行之后，`report.md` 是这样的：

<<< @/upstream/skills/statechart/scripts/test/corpus/MediaPlayer/report.md{md}

`chart.mmd` 里，“Stopped”和“Loud”被标成 `mayBreak`（只在部分组合下违反），bug 路径上的状态被标成 `bugPath`：

<<< @/upstream/skills/statechart/scripts/test/corpus/MediaPlayer/chart.mmd{text}

交接时 Agent 会说：`LoudWhenStopped`（“没在放歌时音量不能是大声档”）被打破，最短路径只有一步，在停止状态下调高音量就到了。如果这个模型描述的是真实播放器代码，Agent 还要在真实应用里复现这一步，复现不了就先怀疑模型。

### 值得学的地方

- **图从被检查的模型生成，而不是另画。** 这样图和模型永远一致。交接给非专业读者的东西，最怕“图上画的”和“实际验证的”是两回事。
- **view 可以美化，但不能撒谎。** Lean 模式里，编译器硬性规定 view 不能隐藏有问题的节点、不能改可信等级、不能把未证明的分支变绿，违反就退出码 2。TLA+ 模式里，隐藏步骤要守四条规则，并在交接中列出被隐藏的步骤。可读性和诚实性被分在两层：措辞交给 view，结论只来自检查器。
- **工具本身的工程纪律。** 输出目录必须新建或为空；结果先写到暂存目录、最后原子 rename；进程组加看门狗保证不留孤儿进程；TLC 和 Lean 的版本都钉死并校验。这些细节保证了“同样的输入，任何人重跑都得到同样的图”，这正是 [`create-formal-verification-skill`](/skills/create-formal-verification-skill) 要求的“重跑便宜、版本可复现”。

## 中文译文

| 字段 | 内容 |
|---|---|
| `name` | `statechart` |
| `description` | 用 TLC 检查一个 TLA+ 模型，或者检查一个 Lean 4 证明，然后画成 Mermaid。TLA+ 报告最短的 bug 路径；Lean 4 报告用平白英文写的引理图、证明树、缺口、失败的步骤、原生代码和自定义公理。用于 `/statechart`。 |
| `disable-model-invocation` | `true`（模型不会自动调用，只能由用户输入命令触发） |

# Statechart

用操作者自己的话，画出一个 TLA+ 系统如何在状态之间转移，或者一个 Lean 4 证明是怎么成立的。

## 运行

`scripts/statechart` 用 Node 22.18 到 22.x、Node 23.6 或更高、Bun 1.1.5 或更高、或者 Deno 2.0 或更高来运行 `scripts/statechart.ts`。在原生 Windows 上，用 Node 22.18 到 22.x 或 Node 23.6 或更高，运行 `node --disable-warning=ExperimentalWarning <skill dir>/scripts/statechart.ts`。第一个位置参数决定是 TLA+ 模式还是 Lean 4 模式。两种模式下，`--out DIR` 都必须是新的或空的目录。

### TLA+ 模型

在仓库外的一个临时目录里工作，写一个 TLA+ spec 和它的配置，然后运行：

```sh
<skill dir>/scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]
```

第一次 TLA+ 运行会用 mise 安装 TLC 和 Java，需要联网。`--tactics` 只对 `.lean` 文件有效，用在 `.tla` 输入上会以退出码 2 结束。

### Lean 4 证明

对一个钉在 Lean `v4.34.1` 的 `.lean` 文件，或者一个没有 `lean-toolchain` 的独立 `.lean` 文件运行：

```sh
<skill dir>/scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]
```

- `THEOREM` 接受完整的声明名，或者在 `FILE.lean` 里唯一的带点后缀。unsafe 声明和不是定理的定义会以退出码 2 结束。
- 把 `--out` 指向仓库外的一个临时目录，免得图落进你的检出目录。不给 `--out` 时，输出写到 `FILE.lean` 旁边的 `<short-theorem>-proof`。
- `--view FILE` 把一个平白英文的 view 模块应用到 `lemmas.mmd` 和 `proof.mmd` 上。
- `--tactics` 在 `proof.mmd` 的方框里显示原始的 Lean tactic 行。
- `--config` 只对 TLA+ spec 有效，用在 `.lean` 输入上会以退出码 2 结束。
- 工具链查找顺序：先看 `LEAN_SYSROOT`，再从包根目录看 `PATH` 上的 `lean` 和 `lake`，再看用 `mise` 的 `http:lean` 钉住的 `v4.34.1` 安装。每个找到的二进制都必须报告 `v4.34.1`。任何别的钉版或版本都会以退出码 2 结束。
- 在 Lake 包上运行时，会就地调用 `lake setup-file`。`lake setup-file` 会写出被 gitignore 的 `.lake/` 目录，包里没有 `lake-manifest.json` 时还可能创建一个。先把 Lake 包复制到一个临时目录，这样 `.lake/` 就不会落进你的检出目录。

## TLA+ 工作流

### 写 spec

- 把操作者同意的每一条规则写成一个 `INVARIANT`。一条规则可以检查一个界面、一个结果、一个存储的值或一条消息。规则需要什么变量就加什么变量，永远不要为了让规则成立而削弱它。
- 把 `Next` 写成多个动作的析取，比如 `YouPressPlay \/ YouPressStop`。否则 TLC 会把每一步都叫做 `Next`。
- 一个没有出路的状态会打破 `NoDeadlock`，即使它是一个合法的终止状态。如果某个 `INVARIANT` 或 `PROPERTY` 已经用了 `NoDeadlock` 这个名字，这条规则就叫 `CHECK_DEADLOCK`。给 `Next` 加一个什么都不做的终止动作，比如 `Done == phase \in {"paid", "failed"} /\ UNCHANGED vars`，并在 `step()` 里给它起个标签。

### 选 TLA+ 图的形状

把操作者用的状态标签、箭头标签、阶段、颜色和标题放进一个 `--view FILE` 模块。它导出的 `state(vars)` 决定图的形状：

- 返回字符串，画平铺的图：`export const state = (v) => (v.paid ? "Paid" : "Paying");`
- 返回数组，画父子状态：`export const state = (v) => v.main.split(".");`
- 返回对象，每个键画一个并行区域：`export const state = (v) => ({ Playback: v.playback, Volume: v.volume });`

用操作者看到的或关心的东西给状态起标签，比如“Paying”或“Lease held, write pending”，不带变量名。在 `vars` 里，一个 TLA+ 序列是一个从 1 开始编号的对象，所以 `v.pc[1]` 就是 `pc[1]`。集合是数组。

导出 `step(action, from, to)`，根据 TLC 的动作名和前后的 `vars` 给箭头起标签。写操作者看到发生了什么，比如“you press play”或“the connect fails”，不带代码或 TLA+ 动作名。两个动作产生同一个图上转移时，给它们同一个标签，让它们共用一条箭头。

一步需要某个条件才能发生时，把条件用操作者的话放在方括号里接在后面，比如 `you press play [while the file loads]`。在区域图里，不要给其他区域写方括号。命令会自动加上其他区域的条件，比如 `[when Offline]`，而自己写的方括号会覆盖它们。当一个没有标签的值决定了目标状态时，在标签里说出结果，比如“the roster read fails”。

view 还可以导出三个可选属性：

- `group(vars)` 返回一个阶段名。如果一个图上状态背后的模型状态属于不同的组，这个图上状态就不上色。
- `colors` 把每个组名映射到 `blue`、`orange`、`purple`、`yellow`、`teal`、`tan` 或 `pink`。
- `title` 设置图的标题。

让 `state()`、`group()` 和 `step()` 只依赖它们的参数。命令对每个模型状态最多调用一次 `state()` 和 `group()`，对每一步最多调用一次 `step()`，并把这些答案同时用于图和 `report.md`。

图会省略那些停留在同一个状态标签里的步骤。操作者必须看到这样一步时，把这个标签拆开。

争取箭头不超过 20 条。先把 `state()` 的标签变粗。合并表现一样的值，去掉操作者不需要的细节，比如一个返回后什么都不改变的进行中调用。保留每一个 bug 路径上的状态和每一个标记。永远不要把一个 `breaks` 状态变成 `mayBreak`，也不要合并打破不同规则的状态。如果图还是太乱，让 `step()` 对不需要的步骤返回 `null`，比如一个通用的重置，或者一条重复的箭头。隐藏步骤时，遵守四条规则：

- 每个图上状态都要能从某个起始状态沿箭头到达。
- 在模型里还能往下走的每个图上状态，至少保留一条出去的箭头。
- 一条箭头背后的步骤，要么全部隐藏，要么一个都不隐藏，这样你才不会收窄它的条件。
- 在交接里列出被隐藏的步骤。

### 读 TLA+ 报告

- 当一个状态背后的每一个模型状态都打破某条规则时，它得到 `breaks`；只有一部分打破时，得到 `mayBreak`。图例按标记列出被打破的规则，并把多条规则合并到同一个标记上，所以在交接里要说清楚哪个状态打破哪条规则。在区域图里，当包含某个状态的每一种区域状态组合都可能打破某条规则时，这个状态得到一个标记。当某个组合可能打破一条规则、而它的状态都没有标记时，这个组合里的每个状态都得到一个标记。
- TLC 会越过已经违反规则的状态继续探索，所以图里会包含 bug 之后的状态，而一个无界的模型可能永远跑下去。把常量设小，或者加一个 `CONSTRAINT`。
- 用了 `VIEW` 或 `SYMMETRY` 时，TLC 会把等价的状态折叠成一个代表。一条箭头可能指向这个代表，而不是这一步实际到达的状态，`report.md` 会在出现这种情况时注明。
- TLC 会检查越过 `CONSTRAINT` 或 `ACTION_CONSTRAINT` 的状态是否违反规则，但不会继续探索它们，也不会检查它们是否死锁。只有当一条最短 bug 路径终止在一个越界状态时，图才会画出这个状态，`report.md` 会给出那条路径。TLC 也会在被 `ACTION_CONSTRAINT` 排除的步骤之后检查规则，即使另一条路径也能到达下一个状态。只有当一条最短 bug 路径以一个被排除的步骤结尾时，图才会画出这个步骤。
- 命令用一个 worker、按原样的配置运行 TLC。一条规则被打破时，它去掉这条规则，重跑 TLC，直到没有规则被打破。第一次打破之后的重跑，在 100,000 个不同状态处停止。如果某次重跑撞到这个上限，或者因为错误停下，`report.md` 会在 “Rules not checked” 下列出被跳过的规则，图也不会标记它们。这些规则可能成立，也可能被打破。要检查它们，就从配置里删掉已经被打破的规则，或者把模型缩小。因为这个上限模块改变了 TLC 的变量顺序，一次 `PROPERTY` 的重跑可能返回一个不同的反例。
- `tlc.out` 存着 TLC 按原样的配置运行时的输出。当图里没有画出某条被打破规则的 bug 路径时，`tlc-RULE.out` 存着找到它的那次运行的输出。当 Java 带 `-XX:+UseParallelGC` 运行、而 TLC 把它的第一条警告重复了一遍时，`tlc.out` 只记录这条警告一次，因为 TLC 在 `-tool` 输出里省掉了重复的那条。

## Lean 4 工作流

一次运行把 `FILE.lean` elaborate（展开）一次，并往 `--out` 里写最多四个文件：

- `lemmas.mmd` 画定理依赖关系的 `flowchart TD`，最多 60 个节点。每个引理先显示它的文档字符串摘要（在词或分句的边界处截断），下面是它的短名，图例注明 `Arrows mean uses`（箭头表示“用到”）。实线边只跨过编译器生成的辅助定义。虚线的 `via def` 边跨过用户定义、opaque 或归纳类型。粗边标出最短的未证明路径。
- 定理有 tactic 步骤时，`proof.mmd` 画证明树的 `flowchart TD`，最多 40 个块。方框里省掉类型和绑定变量的前导部分，并在嵌套的拆分里去掉重复的父级前缀，比如 `mp.`。它们把 Lean 的标准情况标签 `mp`、`mpr`、`inl`、`inr`、`zero`、`succ`、`nil`、`cons`、`true` 和 `false` 翻译成平白英文。不加 `--tactics` 时，方框省掉原始的 tactic 脚本，只显示断言、新引入的局部假设、调用的引理和结果：`Proven`（已证明）、`Unproven gap (sorry)`（未证明缺口）、`Failing step`（失败的步骤）、`Open goal`（未关闭的目标）或 `Depends on unproven gap`（依赖未证明的缺口）。
- `report.md` 列出审计结论、最短的未证明路径、完整的公理清单、每个块未截断的假设、目标和 tactic 脚本、引理的陈述，以及限定在目标定理范围内的 Lean 诊断信息。
- `facts.json` 存着 `scripts/lean/Extract.lean` 输出的 `format: 1` JSON。

### 写一个 Lean 4 view

把平白英文的标题、断言摘要、组名和分支描述放进一个 `--view FILE` 模块：

- `title` 是一个字符串，或者 `{ lemmas?: string, proof?: string }`。
- `lemma(info)` 返回一个平白英文字符串、`{ label, group?, hide? }`、`null`（隐藏一个干净的辅助引理），或者 `undefined`。
- `group(info)` 返回一个平白英文的子图标题，用来替换原始的模块名，或者返回 `null`、`undefined`。
- `branch(info)` 给证明树的一个节点返回一个平白英文字符串，或者 `{ label, detail? }`。`info` 带有稳定的 `id` 值，比如 `"root"` 和 `"root.0"`，以及 `goal`、`newHyps`、`tactics`、`lemmas`、`status`、`caseTag`、`rawCaseTag`、`depth`、`isRoot`、`isLeaf` 和 `times`。当 `times > 1` 把目标不同的分支折叠在一起时，`info.goal` 是 `""`，`info.newHyps` 为空。
- `caseLabel(tag, info)` 给一个拆分分支返回一个平白英文的边标签，或者返回 `undefined`。

编译器强制执行三条可靠性规则：

- view 永远不能隐藏目标定理、任何带 `sorry` 或失败步骤的节点、任何自定义公理、任何原生计算节点，或者任何依赖未证明缺口或公理的引理。view 试图隐藏其中之一时，命令以退出码 2 结束。
- view 永远不能改变可信等级，也不能把一个未证明的分支变成绿色。状态类别、红色或琥珀色的形状、粗边和可信徽标，永远来自 Lean 的事实。
- 当 view 隐藏一个干净的辅助引理时，编译器会跨过它补上传递的依赖边，保留所有公理，让 `checkAxioms` 仍然和 `Lean.collectAxioms` 一致，并在图例和 `report.md` 里记下隐藏的数量。

### 退出码和可信边界

- 退出码 `0` 表示一个闭合的证明，最多只用到了 `propext`、`Classical.choice` 和 `Quot.sound`。
- 退出码 `1` 表示一个审计发现：`sorry`、目标定理里一个失败的步骤、一个未关闭的目标、未经检查的原生代码（比如 `native_decide` 或 `Lean.ofReduceBool`），或者一个自定义公理。
- 退出码 `2` 表示参数无效、`--view` 的导出有问题或违反可靠性规则、不支持的 Lean 钉版、一个带 `module` 头的文件、找不到或有歧义的定理，或者 `checkAxioms` 或 `checkTree` 的不变式失败。
- 退出码 `130` 或 `143` 表示 `SIGINT` 或 `SIGTERM` 停止了运行，杀掉了 worker 进程组，什么都没写。

tactic 抽取会 elaborate 包里的代码，所以 Lean 图是用来解释证明的，不能代替一次独立的构建或公理验证关卡。

## 展示图

TLA+ 展示 `chart.mmd`；Lean 4 先展示 `lemmas.mmd`，`proof.mmd` 作为可选的下钻。都用 `mermaid` 代码块展示。

对于 TLA+，画图预算是 TLC 按原样的配置数出的 500 个状态。超过 500 个状态时，命令只画 bug 路径；没有规则被打破时，不写 `chart.mmd`。它仍然会检查每一条规则，`report.md` 会给出状态数和每一条 bug 路径。要画出整张图，就把模型缩小。

当操作者要一张图片，或者一张图大到当文本读不了时，按 [`references/render.md`](#reference-render) 用 Pele 渲染。除非操作者要求，不要用别的渲染器。

## 交接

把每张图、它的 Mermaid 文本，以及把文件重新生成到一个新 `--out` 目录的命令，交给操作者。

- 对于 TLA+，每个 bug 加一行：规则、操作者对这条规则的那句话，以及 `report.md` 里带编号的路径。说明模型没包括什么，以及被 `--view` 隐藏的步骤。
- 对于 Lean 4，以平白英文的引理图 `lemmas.mmd` 开头，`proof.mmd` 作为可选的下钻附上。列出每一条未证明路径和 `report.md` 里的退出结论，并注明被 `--view` 隐藏的辅助引理。

当一个 TLA+ 模型描述的是代码时，把每一条 bug 路径在真实代码上重放一遍，用测试或现场复现，一个动作一步。如果某个 bug 没有出现，在证明之前，先把模型当作是错的。

## 英文原文

::: details 展开英文原文（skills/statechart/SKILL.md）
<<< @/upstream/skills/statechart/SKILL.md{md}
:::

::: details 展开脚本入口：启动器（skills/statechart/scripts/statechart）
<<< @/upstream/skills/statechart/scripts/statechart{sh}
:::

::: details 展开脚本入口：CLI（skills/statechart/scripts/statechart.ts）
<<< @/upstream/skills/statechart/scripts/statechart.ts{ts}
:::

## reference：render.md {#reference-render}

### 中文译文

# 渲染一张图

在仓库外一次性安装 npm 包 `pele@1.9.0`。用 Pele 渲染你要展示的每一个 `.mmd` 文件，把每个 SVG 写在对应 `.mmd` 文件旁边，用同样的文件名。把每个 SVG 交给操作者。见 [Pele API](https://pele.run/api)。给 `render` 传 `{ limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 }`，因为 Pele 的默认值对一张 500 个状态的图来说太小。Pele 抛出 `PeleError` 时，把 Mermaid 文本和错误一起展示给操作者。

## 颜色

Pele 忽略 Mermaid 的 `theme` 和 `themeVariables`。在 `.pele` 上设置 `--pele-*` CSS 变量，变量列表见 [Pele 主题参考](https://pele.run/theming)。

对于 TLA+ 的 `stateDiagram-v2` 图，每个状态带上它所在组的颜色类，比如 `class sN teal`。坏状态带上 `breaks` 或 `mayBreak`，最短 bug 路径带上 `bugPath`，被一个 `PROPERTY` 反例无限重复的状态带上 `repeats`。`.mmd` 文件里只有 `breaks` 和 `mayBreak` 有 `classDef` 行。

对于 Lean 4 的 `flowchart TD` 图，`lemmas.mmd` 和 `proof.mmd` 会为 `target`、`goalRoot`、`subRoot`、`termRoot`、`closed`、`sorry`、`error`、`open`、`axiom`、`native`、`restsOn`、`doubtPath`、`folded`、`stub` 和 `note` 输出 `classDef` 和 `class` 行。流程图节点渲染成 `rect`、`polygon` 或 `circle`，所以下面的 CSS 规则三种都匹配。

Pele 把 `classDef` 的颜色写成内联的 `style` 属性，它的优先级高于普通的 CSS 规则。下面的标记规则用了 `!important`，这样深色模式才能覆盖那些内联颜色；并且它们写在组颜色之后，这样标记会显示在组颜色之上。把这个 `<style>` 块放在根 `<svg>` 元素里的最前面，这样 SVG 是合法的 XML，并且跟随查看者的浅色或深色主题。

```css
.pele {
  --pele-bg: #ffffff;
  --pele-fg: #1c1c1c;
  --pele-muted: #656565;
  --pele-line: #808080;
  --pele-surface: #fcfcfc;
  --pele-surface-alt: #f1f1f1;
  --pele-border: #c9c9c9;
}
.pele .blue rect { fill: #c3e0ff; }
.pele .orange rect { fill: #f0d3bf; }
.pele .purple rect { fill: #e3d5ff; }
.pele .yellow rect { fill: #f0dcbf; }
.pele .teal rect { fill: #bfe3df; }
.pele .tan rect { fill: #e5d9ce; }
.pele .pink rect { fill: #ffcbe6; }
.pele .breaks rect {
  fill: #ffecee !important;
  stroke: #e72e3b !important;
  stroke-width: 2.5px !important;
}
.pele .breaks text {
  fill: #cd2834 !important;
}
.pele .mayBreak rect {
  fill: #fff3e6 !important;
  stroke: #e8730c !important;
  stroke-width: 2.5px !important;
}
.pele .mayBreak text {
  fill: #b85a06 !important;
}
.pele .bugPath rect {
  stroke: #1680f3 !important;
  stroke-width: 2.5px !important;
}
.pele .repeats rect {
  stroke: #9b35d6 !important;
  stroke-width: 2.5px !important;
  stroke-dasharray: 6 3;
}
.pele .target rect, .pele .target polygon, .pele .target circle {
  fill: #e8f2ff !important;
  stroke: #1680f3 !important;
  stroke-width: 2.5px !important;
}
.pele .target text { fill: #0d4ea6 !important; }
.pele .goalRoot rect, .pele .goalRoot polygon, .pele .goalRoot circle {
  fill: #e8f2ff !important;
  stroke: #1680f3 !important;
  stroke-width: 2px !important;
}
.pele .goalRoot text { fill: #0d4ea6 !important; }
.pele .subRoot rect, .pele .subRoot polygon, .pele .subRoot circle {
  fill: #eef2ff !important;
  stroke: #6366f1 !important;
  stroke-width: 2px !important;
}
.pele .subRoot text { fill: #3730a3 !important; }
.pele .termRoot rect, .pele .termRoot polygon, .pele .termRoot circle {
  fill: #f0fdfa !important;
  stroke: #0d9488 !important;
  stroke-width: 2px !important;
}
.pele .termRoot text { fill: #115e59 !important; }
.pele .closed rect, .pele .closed polygon, .pele .closed circle {
  fill: #e9f7ef !important;
  stroke: #229954 !important;
  stroke-width: 1.5px !important;
}
.pele .closed text { fill: #145a32 !important; }
.pele .folded rect, .pele .folded polygon, .pele .folded circle {
  fill: #f3ecff !important;
  stroke: #8b5cf6 !important;
  stroke-width: 1.5px !important;
}
.pele .folded text { fill: #5b21b6 !important; }
.pele .stub rect, .pele .stub polygon, .pele .stub circle {
  fill: #f4f4f5 !important;
  stroke: #71717a !important;
  stroke-width: 1.5px !important;
  stroke-dasharray: 5 3;
}
.pele .stub text { fill: #52525b !important; }
.pele .note rect, .pele .note polygon, .pele .note circle {
  fill: #fafafa !important;
  stroke: #d4d4d8 !important;
  stroke-width: 1px !important;
}
.pele .note text { fill: #52525b !important; }
.pele .doubtPath rect, .pele .doubtPath polygon, .pele .doubtPath circle {
  stroke: #e72e3b !important;
  stroke-width: 2.5px !important;
}
.pele .open rect, .pele .open polygon, .pele .open circle,
.pele .axiom rect, .pele .axiom polygon, .pele .axiom circle,
.pele .restsOn rect, .pele .restsOn polygon, .pele .restsOn circle {
  fill: #fff3e6 !important;
  stroke: #e8730c !important;
  stroke-width: 2.5px !important;
}
.pele .open text, .pele .axiom text, .pele .restsOn text {
  fill: #b85a06 !important;
}
.pele .sorry rect, .pele .sorry polygon, .pele .sorry circle,
.pele .error rect, .pele .error polygon, .pele .error circle,
.pele .native rect, .pele .native polygon, .pele .native circle {
  fill: #ffecee !important;
  stroke: #e72e3b !important;
  stroke-width: 2.5px !important;
}
.pele .sorry text, .pele .error text, .pele .native text {
  fill: #cd2834 !important;
}
@media (prefers-color-scheme: dark) {
  .pele {
    --pele-bg: #1f1f1f;
    --pele-fg: #f5f5f5;
    --pele-muted: #acacac;
    --pele-line: #939393;
    --pele-surface: #121212;
    --pele-surface-alt: #2c2c2c;
    --pele-border: #4e4e4e;
  }
  .pele .blue rect { fill: #1b3857; }
  .pele .orange rect { fill: #573117; }
  .pele .purple rect { fill: #3c2e57; }
  .pele .yellow rect { fill: #573d17; }
  .pele .teal rect { fill: #174641; }
  .pele .tan rect { fill: #3d3127; }
  .pele .pink rect { fill: #57233e; }
  .pele .breaks rect {
    fill: #2e2021 !important;
    stroke: #cf2b35 !important;
  }
  .pele .breaks text {
    fill: #ff6463 !important;
  }
  .pele .mayBreak rect {
    fill: #2e2619 !important;
    stroke: #d0700f !important;
  }
  .pele .mayBreak text {
    fill: #ffa257 !important;
  }
  .pele .bugPath rect {
    stroke: #116dd2 !important;
  }
  .pele .repeats rect {
    stroke: #9a3fcf !important;
  }
  .pele .target rect, .pele .target polygon, .pele .target circle {
    fill: #172d47 !important;
    stroke: #4c9aff !important;
  }
  .pele .target text { fill: #9cc9ff !important; }
  .pele .goalRoot rect, .pele .goalRoot polygon, .pele .goalRoot circle {
    fill: #172d47 !important;
    stroke: #4c9aff !important;
  }
  .pele .goalRoot text { fill: #9cc9ff !important; }
  .pele .subRoot rect, .pele .subRoot polygon, .pele .subRoot circle {
    fill: #1e1b4b !important;
    stroke: #818cf8 !important;
  }
  .pele .subRoot text { fill: #c7d2fe !important; }
  .pele .termRoot rect, .pele .termRoot polygon, .pele .termRoot circle {
    fill: #134e4a !important;
    stroke: #2dd4bf !important;
  }
  .pele .termRoot text { fill: #99f6e4 !important; }
  .pele .closed rect, .pele .closed polygon, .pele .closed circle {
    fill: #153323 !important;
    stroke: #34d399 !important;
  }
  .pele .closed text { fill: #86efac !important; }
  .pele .folded rect, .pele .folded polygon, .pele .folded circle {
    fill: #2c1f4a !important;
    stroke: #a78bfa !important;
  }
  .pele .folded text { fill: #ddd6fe !important; }
  .pele .stub rect, .pele .stub polygon, .pele .stub circle {
    fill: #27272a !important;
    stroke: #a1a1aa !important;
  }
  .pele .stub text { fill: #d4d4d8 !important; }
  .pele .note rect, .pele .note polygon, .pele .note circle {
    fill: #262626 !important;
    stroke: #52525b !important;
  }
  .pele .note text { fill: #d4d4d8 !important; }
  .pele .doubtPath rect, .pele .doubtPath polygon, .pele .doubtPath circle {
    stroke: #cf2b35 !important;
  }
  .pele .open rect, .pele .open polygon, .pele .open circle,
  .pele .axiom rect, .pele .axiom polygon, .pele .axiom circle,
  .pele .restsOn rect, .pele .restsOn polygon, .pele .restsOn circle {
    fill: #2e2619 !important;
    stroke: #d0700f !important;
  }
  .pele .open text, .pele .axiom text, .pele .restsOn text {
    fill: #ffa257 !important;
  }
  .pele .sorry rect, .pele .sorry polygon, .pele .sorry circle,
  .pele .error rect, .pele .error polygon, .pele .error circle,
  .pele .native rect, .pele .native polygon, .pele .native circle {
    fill: #2e2021 !important;
    stroke: #cf2b35 !important;
  }
  .pele .sorry text, .pele .error text, .pele .native text {
    fill: #ff6463 !important;
  }
}
```

### 英文原文

::: details 展开英文原文（skills/statechart/references/render.md）
<<< @/upstream/skills/statechart/references/render.md{md}
:::
