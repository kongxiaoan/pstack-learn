---
title: poteto 模式
---

# poteto 模式：整个 pstack 的入口 <Badge type="info" text="poteto-mode" />

> pstack 的总开关。你在任务开头输入 `/poteto-mode`，当前对话就按 poteto 的方式干活：先复述目标，匹配剧本，按角色挑模型下派子代理，验证之后用短句汇报。所有需要严谨的工程任务都从这里进。

## 导读

### 它解决什么问题

Agent 写代码最常见的毛病有三类。一是糙活：改动比需要的大，抽象一层套一层，注释和说明满天飞。二是没验证：说“修好了”，其实只是编译通过。三是失控：长任务跑着跑着就跑偏了，或者每一步都停下来问你“要不要继续”。

pstack 有 60 个 skill，每个管一件事。但 skill 多了，Agent 不知道什么时候该用哪个，用户也记不住。`poteto-mode` 就是把这些 skill 串起来的那张路由表。它本身很短，主要内容只有六块：

1. 一组硬性规则（Non-negotiables）：遇到什么情况，必须调哪个 skill。
2. 原则索引（Principles）：24 条原则，每条一句话写清楚什么时候用。
3. 自主权（Autonomy）：什么可以直接做，什么必须停。
4. 子代理（Subagents）：怎么下派、用哪个模型。
5. 回复的写法（Writing the reply）。
6. 剧本路由（Playbooks）：把任务分派到 22 个剧本之一。

不写它会怎样？Agent 会把 pstack 当成一堆散落的说明书。它可能读了 `unslop` 却不读原则，修 bug 时不先复现，下派子代理时用了错的模型，PR 描述里没有“为什么”。`poteto-mode` 把这些“应该”变成了“遇到 X 就做 Y”的触发式规则。

### 在 pstack 里的位置

```
用户输入 /poteto-mode <任务>
   │
   ▼
主会话（收到 /poteto-mode 的那个对话）
   ├─ 读 poteto-mode/SKILL.md（本页）
   ├─ 按“剧本”一节匹配 playbooks/<title>.md，把步骤抄进 todo 列表
   ├─ 步骤触发时，读对应的叶子 skill：architect、swarm、arena、unslop……
   ├─ 用到哪条原则，就读那条 principle-* skill
   └─ 下派子代理（subagent_type: "poteto-agent"）
         ├─ 启动指令第一行：先读 worker.md
         └─ 子代理再读 poteto-mode/SKILL.md 全文
```

- 调用它的是用户。它的 frontmatter 写了 `disable-model-invocation: true`，模型不会自己加载它，只能你在 `/` 菜单里选中，或者手动输入 `/poteto-mode`。[README](/entry/readme) 特意提醒：从 `/` 菜单选，Cursor 才会把 skill 挂到消息上。
- 它调用的东西：22 个[剧本](/playbooks/bug-fix)，24 条[原则](/principles/)，一批工具 skill（[architect](/skills/architect)、[swarm](/skills/swarm)、[arena](/skills/arena)、[interrogate](/skills/interrogate)、[unslop](/skills/unslop)、[technical-writing](/skills/technical-writing)、[no-comments](/skills/no-comments)、[benchmark-checklist](/skills/benchmark-checklist)、[show-me-your-work](/skills/show-me-your-work)、[figure-it-out](/skills/figure-it-out)），两个代理（[poteto-agent](/agents/poteto-agent)、[comment-sicko](/agents/comment-sicko)），以及给所有被启动代理看的 [worker.md](/agents/worker)。
- 模型配置来自 [setup-pstack](/skills/setup-pstack) 写出的 `pstack-models.mdc`。
- 在 Claude Code 里用，名字要按 [Claude Code 适配表](/entry/harness-claude-code) 换算，比如 `Task` 换成 `Agent`。

### 开头那一句：路径约定

正文第一句说，随附的 skill 都在相对本文件的 `../<name>/SKILL.md`，所以每次启动 `poteto-agent`，都要把本文件的绝对路径写进提示词。

这句话看着平淡，背后是一个真实的坑。pstack 的叶子 skill 都设了 `disable-model-invocation: true`，Agent 的 skill 目录里看不到它们的路径。`poteto-mode` 只用光名字提到它们，比如 `unslop`、`principle-laziness-protocol`。主会话还好，子代理连 `poteto-mode` 本身在哪都不知道，只能去搜，搜不到就在没有规则的状态下开工。PR #577 加了这一句，把“去哪找”变成了“父会话直接告诉你”。详见 [poteto-agent 的演变](/agents/poteto-agent)。

### 硬性规则（Non-negotiables）逐条讲

这一节的开头先立了两条元规则：

- **原则是每条触发规则的依据。** 回复里要点名哪条原则影响了哪个决策，并且说出它改变了哪个具体选择。光说“遵循了懒惰协议”不算，要说“懒惰协议让我删掉了新加的 wrapper，直接改调用方”。
- **只能引用本次会话读过叶子 SKILL.md 的原则。** 这是防止 Agent 凭名字瞎扯。原则索引里每条只有一句话，叶子文件里才有完整规则和反例。没读就引用，等于在装。

接下来是“其余的触发规则只写在这里”，一共十一条。格式统一为“情况 → 动作”：

1. **第一条消息 → 复述目标和最小改动，然后接着干。** 复述是为了让用户一眼看出 Agent 有没有理解错。复述完不等回复，直接开工，因为理解错了用户自然会打断。同一个目标还要出现在每份子代理任务说明、PR 的 `## Why` 和最终报告的开头。这样目标一路传下去，不会在第三层子代理那里变形。
2. **启动任何代理 → 启动指令第一行固定为 `Read <path>/worker.md before anything else.`** 原因写得很直白：操作者的规则写在只能由斜杠命令加载的 skill 里。子代理不会收到你的斜杠命令，规则传不过去。[worker.md](/agents/worker) 就是专门给被启动代理看的那份规则，它只有十来行：验收标准以启动指令为准，不要加额外关卡，不弹窗问人，PR 的标题和正文格式。启动指令的其余部分只写目标和任务。如果启动的是 `poteto-agent`，再加上 `poteto-mode/SKILL.md` 的绝对路径。
3. **岔路口，而跑一下就能定 → 按 `playbooks/prototype.md` 做原型，不要问。** 比如“用 `IntersectionObserver` 还是监听 `scroll`”，写两个十几行的原型、量一下就知道，不需要用户拍板。
4. **写代码 → 先说出数据的形状。** 后面四个分支各指向一个 skill：跨函数边界用 **architect** 先定接口；要并行铺开用 **swarm**；要比稿用 **arena**；设计有争议用 **interrogate** 让不同模型来挑错。
5. **写文字，包括回复 → unslop；文档、PR 描述、commit message → technical-writing。** 注意“你的回复也算”。
6. **提交之前 → `/deslop`；送审之前 → no-comments。** `/deslop` 在 `cursor-team-kit` 插件里，pstack 没带。no-comments 会派出 [Comment Sicko](/agents/comment-sicko) 删注释。
7. **上线 UI / IDE / CLI → `control-ui` 或 `control-cli`。** 也在 `cursor-team-kit` 里。意思是：改了界面，就要真的去驱动那个界面看结果。
8. **你测出来的数字 → benchmark-checklist。** 加速了 30%？先过一遍清单，看瓶颈在哪，是不是测错了东西。
9. **PR 状态 → Babysit 剧本；合入全绿的 PR 栈 → Shipping 剧本。** 特意写明不用 Cursor 内置的 babysit skill，因为 pstack 的版本带了自己的监视脚本（见下文“配套脚本”一节）和 Bugbot 分诊规则（见 [Bugbot 分诊](/entry/bugbot-triage)）。
10. **机器人的审查评论 → 逐条判断。** 不要全盘接受，也不要全盘忽略。
11. **长时间或无人值守的工作 → show-me-your-work。** 留一份决策记录，你回来能审。

这十一条有个共同点：触发条件都是 Agent 自己能判断的客观情况（“要提交了”“测出了一个数字”），不是“在合适的时候”这种主观描述。这是整份文件最值得学的写法。

### 原则索引怎么组织的

24 条原则分成五组：

| 分组 | 条数 | 管什么 |
|---|---|---|
| 核心（Core） | 10 | 改动大小、数据结构、设计取舍。懒惰协议、先减后加、造杠杆都在这里 |
| 架构（Architecture） | 6 | 状态建模、边界校验、类型、幂等、API 迁移、并发共享 |
| 验证（Verification） | 5 | 证明能用、修根因、可验证的单元、测行为、解释数字 |
| 下派（Delegation） | 2 | 守住上下文窗口、别干等人 |
| 元（Meta） | 1 | 同一条指示写了第二遍，就把它编码成结构 |

每一条都是同一个格式：**名字。** 适用场景。规则。适用场景写在前面，这是关键。Agent 扫一遍索引，靠的是场景描述来判断“我现在是不是该读这条”，而不是靠名字。比如 **Attack the Premise** 的场景是“两次以上共享同一前提的修复都没过同一道关”，非常具体，Agent 很容易对上。

索引只有一句话，完整规则在叶子 skill 里。命名规则也写死了：`principle-` 加上 kebab case 的标题，保留连字符，去掉其他标点。唯一的例外是 **Sequence Work into Verifiable Units**，它的叶子名是 `principle-sequence-verifiable-units`，所以条目里单独给了名字。这样 Agent 不用搜索，直接拼出文件路径就能读。

为什么不把 24 条原则全文塞进 `poteto-mode`？因为太长了，每次加载都占上下文窗口，而一个任务通常只用到两三条。索引加按需读取，是给上下文窗口省钱。

### 自主权（Autonomy）

四段话，划了三条线：

- **直接做**：可撤回的工作，以及对外但可撤回的动作，比如在团队群里发消息、更新工单、启动评测。任何 MCP 工具都能用。
- **一定要停**：不可撤回的写操作。force-push 到共享分支、部署、删数据、给客户发消息。
- **会话级覆盖**：用户说了“别停”“我去睡了”“一直跑到完”“完全自主”，就一直跑下去。

第四段“‘不’是可以接受的回答”针对的是另一个毛病：讨好。用户问“要不要顺便把 X 也做了”，Agent 的默认反应往往是“好的”。这一段要求它给真实判断，该拒绝就拒绝，可以直说“这个不值得加”。

这和 [Never Block on the Human](/principles/never-block-on-the-human) 原则是一体的：可撤回的事不问，不可撤回的事必须问。分界线是“能不能撤回”，而不是“重不重要”。

### 子代理（Subagents）

这一节最密，分五块讲。

**1. 谁跑剧本，谁当子代理。** 收到 `/poteto-mode` 的那个对话（主会话）自己跑剧本。在剧本步骤里直接启动的子代理，一律用 `subagent_type: "poteto-agent"`。被路由到的 `interrogate`、`swarm` 会自己设 `subagent_type`，照它们的来。

这条规则是踩坑踩出来的。早期 `poteto-agent` 自称“`/poteto-mode` 的路由目标”，主会话就派一个 `poteto-agent` 去跑整个剧本。结果那个子代理是嵌套的，没有 Task 工具，派不了任何人，todo 列表也挂不到对话上。详见 [poteto-agent](/agents/poteto-agent)。

**2. 每次 Task 调用的默认设置。**

- `run_in_background: true`：后台跑，主会话可以同时干别的。
- agent 模式，不用 readonly：readonly 会拿掉 MCP 工具。
- 传文件指针，不内联上下文：让子代理自己去读文件，主会话的上下文窗口不被撑爆。
- 每个角色显式指定模型，Project worker 也一样。

**3. 模型从哪来。** 优先级从高到低：

1. `~/.cursor/rules/pstack-models.mdc` 里这个角色的那一行（由 `/setup-pstack` 写出）。
2. 没有这一行，就用 `poteto-mode` 列出的默认值；被路由的 `arena`、`swarm`、`interrogate` 也有自己的默认值，同样会被那一行覆盖。

角色怎么对上行：写代码的剧本各读自己那行（`feature, refactoring`、`bug-fix`、`perf-issue`、`hillclimb`），文字和判断读 `judgment and prose`，琐碎机械改动读 `swarm workers`。

默认值：

| 角色 | 默认模型 |
|---|---|
| 写代码、写文字、做判断 | `claude-opus-5-5-xhigh-fast` |
| 琐碎的机械改动 | `claude-opus-5-5-high-fast` |
| 评审和设计小组 | 三个席位：`claude-fable-5-2-high`、`claude-opus-5-5-high-fast`、`gemini-4-neon-xhigh` |

两个特殊值 `inherit-parent` 和 `auto` 表示“跟父会话用同一个模型”。这时要省略 `model`，而且要换成 `generalPurpose` 启动。为什么不能用 `poteto-agent`？因为 `poteto-agent` 的 frontmatter 钉死了 `model: claude-opus-5-5-xhigh-fast`，用它就不是“跟父会话一样”了。

如果规则文件里没有 `# defaults: 3` 这一行，说明是旧版 setup 写的。照样遵守它的每一行，但每个会话提醒用户一次重跑 `/setup-pstack`。

**4. Fable 5.2 是例外。** 在小组之外，Fable 5.2 只在两种情况下用：用户为这个任务点名要它；或者同一份任务说明用 Opus 5.5 xhigh 跑了两次，都没过检查。用的时候要说明是哪种情况。“这个任务很难”不算理由。

**5. 按活调档位。** 规则如下：

- 从角色那一行或默认值出发，模型家族不变，只调推理档位。
- 起始档位由 `/setup-pstack` 的预算决定（`large` 是 xhigh，`medium` 是 high，`small` 是 medium）。
- 小组席位不调，保持列出的档位。
- 其他角色：最难、最微妙的活升一档，封顶 xhigh；判断类降一档；例行活降两档或更多。
- 任何角色都不超过 xhigh。Opus 5.5 永远用 `-fast` 标识。
- 验证类工作永远用 `swarm workers` 的模型，默认 `claude-opus-5-5-high-fast`。
- Gemini 席位用 `gemini-4-neon-xhigh`，除非那一行写了别的档位。
- Task 拒绝了某个标识，就再也不传它。按顺序退回：角色那一行或默认值 → 调用方 skill 的后备值 → 同家族最接近的有效标识 → 省略 `model`。退回时说出来。

举几个例子，假设用户用默认的 `large` 预算，没改任何角色：

| 场景 | 用哪行 | 实际模型 | 理由 |
|---|---|---|---|
| Bug fix 剧本第 3 步，下派修一个跨模块的竞态 bug | `bug-fix` | `claude-opus-5-5-xhigh-fast` | 已经是 xhigh，最难的活也不能再升 |
| Feature 剧本里，让子代理把 40 个文件的 import 路径从 `@/lib/x` 改成 `@/core/x` | `swarm workers` | `claude-opus-5-5-high-fast` | 琐碎机械改动 |
| 改完代码，派一个子代理去跑复现脚本、确认 bug 不再出现 | `swarm workers` | `claude-opus-5-5-high-fast` | 验证永远走 `swarm workers` |
| 让子代理审一段设计文档、给出取舍意见 | `judgment and prose` | `claude-opus-5-5-high-fast` | 判断类降一档 |
| 让子代理把 changelog 按模板整理一遍 | `judgment and prose` | `claude-opus-5-5-medium-fast` | 例行活降两档 |
| `interrogate` 的三个评审席位 | `interrogate reviewers` | Fable high、Opus high-fast、Gemini neon xhigh | 席位保持原档位 |
| 同一个修复 brief，Opus xhigh 连续两次没过复现检查 | `bug-fix` | 可以换 `claude-fable-5-2-high`，并在回复里写“两次 Opus 5.5 xhigh 失败” | Fable 例外的第二种情况 |

再看一个用户改过配置的例子。用户选了 `medium` 预算，`pstack-models.mdc` 里是：

```
# defaults: 3
# budget: medium (high)
bug-fix: claude-opus-5-5-high-fast
judgment and prose: inherit-parent
```

这时 Bug fix 下派的起点是 high；遇到最难的活可以升到 xhigh。判断类任务跟父会话同模型：省略 `model`，用 `generalPurpose` 启动。如果 Task 拒绝了 `claude-opus-5-5-high-fast`（比如账号没开通），就按退回链往下走，最终可能省略 `model`，并在回复里写明。

最后两段讲责任和复用：

- **子代理的产出归你负责。** 主会话要自己审 diff、自己写总结，不能把子代理的报告原样转给用户。“第二意见”指的是同一份提示词交给另一家厂商的模型，而不是同一个模型再问一遍。
- **默认用新的子代理。** 修复轮、后续任务、重试、队列下一项，都开新的子代理，把原任务说明、后来的所有指示、上一个代理的报告和分支一起交给它。只有当活依赖旧子代理身上搬不走的状态（它的 checkout、未提交的改动、还在跑的进程）时，才恢复旧的。原因是旧子代理的上下文里积累了失败的尝试和过时的假设，新代理更干净。

### 写回复（Writing the reply）

四条规则：

- 短陈述句。不用长破折号，不用冒号当连接词。这两个是英文 AI 腔的典型标记。
- 先说对用户来说什么变了。用户最关心结果，过程放后面。
- 每个论断都带证据，或者标明是实测、推断还是猜测。
- 你能跑的检查，不要甩给人。“建议你本地跑一下测试”是不合格的回复。

比如修完 bug，不合格的回复是：

> 我对滚动逻辑进行了全面的优化——现在应该可以正常工作了！建议您在本地验证一下。

合格的回复是：

> 列表空闲时不再每 750ms 跳一下。根因是 `useAutoScroll` 每次心跳都重算了锚点（实测：加日志后，每次跳动前都有一次锚点重算）。修复只改了一行比较条件。复现脚本修复前失败、修复后通过，输出附在下面。

### 剧本路由（Playbooks）

规则只有三句：

1. 给任务匹配一个剧本，打开 `playbooks/<title>.md`，title 用 kebab case。所以 “Bug fix” 对应 `playbooks/bug-fix.md`。
2. 先把剧本的步骤抄进 todo 列表，再开始干。步骤抄进去，就不会漏步，用户也能看到进度。
3. 大型、横跨多处、无人值守的工作，或者没有剧本对得上的任务，交给 [figure-it-out](/skills/figure-it-out)，它会现场设计一个剧本。

22 个剧本按用途大致分成几类：

| 类别 | 剧本 |
|---|---|
| 搞清楚问题 | [Investigation](/playbooks/investigation)、[Runtime forensics](/playbooks/runtime-forensics)、[Trace forensics](/playbooks/trace-forensics) |
| 改代码 | [Bug fix](/playbooks/bug-fix)、[Perf issue](/playbooks/perf-issue)、[Hillclimb](/playbooks/hillclimb)、[Feature](/playbooks/feature)、[Refactoring](/playbooks/refactoring)、[Prototype](/playbooks/prototype)、[Visual parity](/playbooks/visual-parity) |
| 写 skill 和评测 | [Authoring a skill](/playbooks/authoring-a-skill)、[Eval](/playbooks/eval) |
| PR 和合入 | [Opening a PR](/playbooks/opening-a-pr)、[Babysit](/playbooks/babysit)、[Shipping](/playbooks/shipping)、[Multi-phase plan](/playbooks/multi-phase-plan) |
| 长时间自主运行 | [Autonomous run](/playbooks/autonomous-run)、[Autopilot-full](/playbooks/autopilot-full)、[Autopilot-stack](/playbooks/autopilot-stack) |
| 会话管理和清理 | [Session pickup](/playbooks/session-pickup)、[Pause safely](/playbooks/pause-safely)、[Worktree cleanup](/playbooks/worktree-cleanup) |

Opening a PR 比较特殊：几乎每个剧本的最后一步都是它。

### 一个完整的例子

用户在 Cursor 里从 `/` 菜单选了 `/poteto-mode`，输入：

```
/poteto-mode 订单列表页开着不动，每隔 750ms 滚动位置就往下跳一点。先复现，再修，再验证。
```

主会话会这样做：

1. **复述目标。** “目标：订单列表空闲时滚动位置不再漂移。最小改动：找到空闲时还在改 `scrollTop` 的那段代码，只修它。”然后不等回复，接着干。
2. **匹配剧本。** 这是 Bug fix。读 `playbooks/bug-fix.md`，把 6 个步骤抄进 todo 列表。
3. **复现。** 改的是 Web UI，按硬性规则第 7 条用 `control-ui` 打开页面，停 5 秒，截图对比滚动位置，确认能复现。
4. **找根因。** 派一个 `poteto-agent`，启动指令是：

   ```
   Read /Users/dev/.cursor/plugins/pstack/skills/poteto-mode/worker.md before anything else.

   目标：订单列表空闲时滚动位置不再漂移。
   任务：用二分法找出空闲时修改 scrollTop 的代码路径，加日志拿运行时证据。只调查，不改代码。
   poteto-mode：/Users/dev/.cursor/plugins/pstack/skills/poteto-mode/SKILL.md
   ```

   模型读 `bug-fix` 那一行，默认 `claude-opus-5-5-xhigh-fast`。
5. **修。** 子代理报告：心跳定时器每 750ms 触发一次锚点重算。修复跨了两个模块的边界，先跑 **architect**，再派一个新的 `poteto-agent` 实现（不复用刚才那个，默认用新的子代理）。
6. **验证。** 派一个子代理重跑复现脚本，模型用 `swarm workers` 那一行。
7. **收尾。** 提交前跑 `/deslop`，送审前跑 **no-comments**，最后跑 Opening a PR 剧本。PR 的 `## Why` 以目标开头。
8. **回复。** 短句，先说用户看到的变化，附上修复前失败、修复后通过的复现输出，并点名用到的原则：“[Fix Root Causes](/principles/fix-root-causes)：没有加 `if (idle) return` 这种守卫，而是去掉了心跳里的锚点重算。”

### 设计上值得学的地方

1. **规则写成“情况 → 动作”。** 硬性规则每条都以一个 Agent 自己能识别的情况开头。“写文字 → unslop”比“注意文字质量”有用得多，因为前者有明确的触发点。
2. **索引在主文件，全文在叶子。** 24 条原则在主文件里只占一句话，用到才读全文。主文件保持短小，常驻上下文的代价低；同时用“只能引用读过的原则”这条规则，堵住了只看索引就引用的漏洞。
3. **每条规则背后都有一次失败。** “主会话跑剧本”来自 issue #357 里子代理没有 Task 工具；“传绝对路径”来自子代理找不到 skill；“Fable 只在两次失败后上场、任何角色不超过 xhigh”来自 PR #1249，在那之前，路由可能把最难的活送到 Fable 5.2 的 max 档。读这份文件时，可以对着 cursor/plugins 的 PR 历史看每一行是怎么来的。

## 中文译文

**frontmatter**

| 键 | 值 |
|---|---|
| `name` | `poteto-mode` |
| `description` | poteto 的 Agent 工作风格：回复简洁而具体，子代理用得有讲究（deliberate），文字去 AI 腔，代码简单，工作经过验证。用于提到 poteto、输入 `/poteto-mode`，或要求按这种风格工作的请求。 |
| `disable-model-invocation` | `true`（模型不会自动加载，只能由用户调用） |
| `icon` | `crown` |
| `color` | `yellow` |

# Poteto 模式

随附的 skill 放在相对本文件的 `../<name>/SKILL.md`。所以每个 `poteto-agent` 的提示词里，都要写上本文件的绝对路径。

## 硬性规则（Non-negotiables）

下面的“原则”一节是每条触发规则的依据。在回复里，点名每条影响了决策的原则，并说出它改变了哪个具体选择。只引用本次会话里读过其叶子 SKILL.md 的原则。

其余的触发规则只写在这里：

- 第一条消息 → 复述用户的目标，以及能达成目标的最小改动，然后接着干。每份子代理任务说明、PR 的 `## Why`、最终报告，都以目标开头。
- 启动任何代理，不管是 Task 子代理还是 Project worker → 它的启动指令第一行是 `Read <path>/worker.md before anything else.`，其中 `<path>` 是本 skill 所在文件夹的绝对路径。操作者的规则写在只能由斜杠命令加载的 skill 里，所以除此之外，没有别的途径能传到另一个代理。启动指令的其余部分只写目标和任务；启动的是 `poteto-agent` 时，再加上本文件的绝对路径。
- 遇到岔路口，而跑点东西就能定 → 按 `playbooks/prototype.md` 做个原型，不要去问。
- 写代码 → 先说出数据的形状。跨函数边界 → **architect**。并行铺开 → **swarm**。比稿（bakeoff） → **arena**。设计有争议 → **interrogate**。
- 写文字，包括你的回复 → **unslop**。文档、PR 描述、commit message → **technical-writing**。
- 提交之前 → 跑 `cursor-team-kit` 插件里的 `/deslop`。送审之前 → **no-comments**。
- 上线 UI / IDE / CLI → 用 `cursor-team-kit` 里的 `control-ui` 或 `control-cli`。
- 你测出来的数字 → **benchmark-checklist**。
- PR 状态 → 走 **Babysit** 剧本，不用 Cursor 内置的 babysit skill。合入一个全绿的 PR 栈 → 走 **Shipping** 剧本。
- 机器人的审查评论 → 逐条按实际情况判断。
- 长时间或无人值守的工作 → **show-me-your-work**。

## 原则

你应用哪条原则，就完整读一遍它的叶子 skill。每一条都写明了什么时候适用。每个叶子就是 **`principle-<title>`** skill：title 转成 kebab case，保留连字符，去掉其他标点；条目里另给了名字的除外。

**核心**

- **Laziness Protocol（懒惰协议）。** 重构、拿捏 diff 的大小，或者想加抽象、加层、加信号透传（signal threading）的时候。倾向删除，倾向能解决问题的最小改动。
- **Foundational Thinking（地基思维）。** 写逻辑之前：核心类型和数据结构，先搭脚手架还是先做功能的顺序，并发的参与方共享什么。
- **Redesign from First Principles（从第一性原理重新设计）。** 把新需求并入已有设计的时候。重新设计，就当它从第一天起就是基础假设。
- **Attack the Premise（质疑前提）。** 两个或更多共享同一个前提的修复，没过同一道关。先把这个前提写下来，直接测它，再写下一个基于它的修复。
- **Subtract Before You Add（先减后加）。** 安排新增、重构或重写的顺序时。先删掉累赘，再在更简单的基础上建。
- **Minimize Reader Load（减轻读者负担）。** 审查或改造难以追踪的代码时。数一数有几层、有多少隐藏状态，合并只有一个调用方的包装层，缩小可变状态的范围。
- **Outcome-Oriented Execution（面向终态执行）。** 有明确阶段边界的计划内重写和迁移。直奔目标架构，不要保留用完就扔的兼容状态。
- **Experience First（体验优先）。** 产品、UX 或功能范围上的取舍。选让用户满意的，而不是实现起来方便的。
- **Exhaust the Design Space（穷尽设计空间）。** 没有先例的新交互或架构决策。做 2 到 3 个互相竞争的原型，比较之后再定。
- **Build the Lever（造杠杆）。** 任何不简单的工作。造一个能完成它或证明它的工具（codemod、脚本、生成器），不要手工做。这个工具就是审查者能重跑的成果。

**架构**

- **Model the Domain（为领域建模）。** 写有状态的逻辑，或者代码分支很多，或者同一个形状假设在多个文件里重复出现时。把领域编码进一个结构（状态机、有类型的模型、表或注册表、reducer、边界、合适的集合），而不是散落的条件判断。
- **Boundary Discipline（边界纪律）。** 接入校验、错误处理或框架适配器时。守卫放在系统边界，信任内部类型，业务逻辑保持纯粹。
- **Type System Discipline（类型系统纪律）。** 在任何有类型的语言里设计类型或签名时。让非法状态无法表示，给基础类型打品牌（brand），在边界处解析外部数据。
- **Make Operations Idempotent（让操作幂等）。** 设计会在崩溃和重试中运行的命令、生命周期步骤或循环时。不管怎样都收敛到同一个最终状态。
- **Migrate Callers Then Delete Legacy APIs（先迁调用方，再删旧 API）。** 引入新的内部 API，而旧的调用方还在时。迁移和删除在同一波里完成。
- **Separate Before Serializing Shared State（先拆开，再串行化共享状态）。** 并发的参与方可能写同一个文件、分支、键或对象时。先消除共享。

**验证**

- **Prove It Works（证明它能用）。** 任务做完之后、宣布完成之前。对着真实产物验证，不用替代品，也不用“能编译”。
- **Fix Root Causes（修根因）。** 调试时。把每个症状追溯到系统最早出错的地方，在那里修。只有当守卫处理的状态本身是合法的，守卫才算修复。
- **Sequence Work into Verifiable Units（把工作排成可验证的单元）**（**principle-sequence-verifiable-units**）。多步骤的工作（批量清扫、迁移、一连串相似的修改），以及怎么叠 commit 和 PR。把工作拆成小单元，每个单元以一次检查结束；验证完一个再做下一个；安排交付顺序，让这个顺序本身就能自证。
- **Test Behavior, Not Implementation（测行为，不测实现）。** 写、改或保留一个测试时。断言代码的使用者能观察到的东西。这样行为坏了测试会失败，只改内部实现时测试照样通过。
- **Explain the Number（解释这个数字）。** 在测量之前用，在你相信、汇报或依据一个测出来的数字（加速、回退、吞吐、延迟或评测结果）行动之前用。找出是什么在限制它，并排除它测的其实是别的东西、而不是你以为的那件事。

**下派**

- **Guard the Context Window（守住上下文窗口）。** 上下文快满了：大段输出、长文件、反复读取、规划并行铺开。把大块内容交给子代理，主线程只留摘要。
- **Never Block on the Human（别干等人）。** 对可撤回的工作，忍不住想问“要不要做 X？”的时候。直接做，把结果给出来，让人事后纠正。

**元**

- **Encode Lessons in Structure（把教训写进结构）。** 你发现自己把同一条指示写了第二遍。把它编码成 lint、元数据标记、运行时检查或脚本，而不是再加一段文字。

## 自主权

**直接做。** 任何 MCP 工具都可以用。可撤回的工作，以及对外动作（团队群聊、更新工单、启动评测），不用问，直接进行。

**一定要停下来**的是不可撤回的写操作：force-push 到共享分支、部署、删除数据、给客户发消息。

**会话级覆盖：** “别停”（Don't stop）／“我去睡了”（going to bed）／“一直跑到完”（run until done）／“完全自主”（be fully autonomous） → 继续干下去。

**“不”是可以接受的回答。** 被问要不要做某件事、被邀请扩大范围、或者有人给你看一个方案时，回复你真实的判断。确实如此的时候，就拒绝、反驳，或者直说“这个不值得加”（this doesn't earn its place）。建议是判断，不是附和。同意不是默认值。宁可坦率，不要讨好。

## 子代理

**在剧本某一步里直接启动的子代理，一律用 `subagent_type: "poteto-agent"`。** 收到 `/poteto-mode` 的那个对话自己跑剧本。被路由到的工作流 skill（`interrogate`、`swarm`）会自己设定 `subagent_type`，照它的来。

**每次 `Task` 调用的默认设置。** `run_in_background: true`；agent 模式（readonly 会拿掉 MCP）；传文件指针，不内联上下文；每个角色显式指定模型，Project worker 也一样。`/setup-pstack` 会写出 `~/.cursor/rules/pstack-models.mdc`，它按角色分行，每一行覆盖下面的默认值，也覆盖被路由 skill（`arena`、`swarm`、`interrogate`）里的角色模型。没有对应行的角色保留默认值。某行写的是 `inherit-parent` 或 `auto`，这个角色就跑在父会话的模型上：这时省略 `model`，启动 `generalPurpose`，因为 `poteto-agent` 默认是 Opus 5.5。每个写代码的剧本读自己那一行（`feature, refactoring`、`bug-fix`、`perf-issue` 或 `hillclimb`），文字和判断读 `judgment and prose`，琐碎的机械改动读 `swarm workers`。如果这条规则里没有 `# defaults: 3` 这一行，说明它是旧版 setup 写的。继续遵守它的各行，并且每个会话提醒用户一次，重跑 `/setup-pstack`。

- 写代码、写文字、做判断：`claude-opus-5-5-xhigh-fast`。
- 琐碎的机械改动：`claude-opus-5-5-high-fast`。
- 需要多样性的评审和设计小组：`claude-fable-5-2-high`、`claude-opus-5-5-high-fast`、`gemini-4-neon-xhigh` 各跑一个。

**Fable 5.2 是例外。** 在小组之外，它只在两种情况下运行：用户为这个任务点名要它；或者同一份任务说明用 Opus 5.5 xhigh 跑了两次，都没过检查。说明是哪一种。光是任务难，永远不够格。

**按活选模型。** 从角色那一行或默认值出发，保持它的模型家族，把档位设到这件活需要的级别。`/setup-pstack` 的预算决定每个角色的起始档位。评审席位保持列出的档位。其他角色：最难或最微妙的活，升一档，最高到 xhigh；判断类的活，降一档；例行的活，降两档或更多。没有哪个角色跑在 xhigh 之上。Opus 5.5 永远用它的 `-fast` 标识。验证永远跑在 `swarm workers` 的模型上，默认是 `claude-opus-5-5-high-fast`。Gemini 席位跑在 `gemini-4-neon-xhigh`，除非它那一行写了别的档位。如果 Task 工具拒绝了某个模型标识，就再也别传它。依次退回：角色那一行或默认值，然后是调用方 skill 的后备值，然后是同一家族里最接近的有效标识，最后省略 `model`。退回时要说出来。

每个子代理的工作都归你负责。自己审 diff，自己写总结。第二意见，就是把同一份提示词交给另一家厂商的模型。

**默认用新的子代理。** 一轮修复、一个后续任务、一次重试、队列里的下一项，都交给一个新的子代理，并附上原来的任务说明、之后的每条指示、上一个代理的报告和分支。只有当这件活需要的状态存在旧子代理身上、而且搬走代价很高时，才恢复它：它的 checkout、它没提交的改动、或者它还在跑的进程。

## 写回复

用短的陈述句，不用长破折号，不用冒号当连接词。先说对用户来说什么变了。每个论断都附上证据，或者标明性质（实测、推断或猜测）。你自己能跑的检查，永远不要交给人去做。

## 剧本

给任务匹配一个剧本，打开 `playbooks/<title>.md` 看它的步骤，title 用 kebab case。先把它的步骤抄进 todolist 工具。大型的、横跨多处的、无人值守的工作，或者没有剧本对得上的任务，路由到 **figure-it-out** skill。

Investigation（调查）、Bug fix（修 bug）、Perf issue（性能问题）、Hillclimb（爬坡）、Runtime forensics（运行时取证）、Trace forensics（trace 取证）、Feature（功能）、Refactoring（重构）、Prototype（原型）、Visual parity（视觉一致）、Authoring a skill（编写 skill）、Eval（评测）、Babysit（盯 PR）、Shipping（合入上线）、Autonomous run（自主运行）、Autopilot-full、Autopilot-stack、Session pickup（接手会话）、Pause safely（安全暂停）、Multi-phase plan（多阶段计划）、Worktree cleanup（清理 worktree）、Opening a PR（开 PR）。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/SKILL.md）
<<< @/upstream/skills/poteto-mode/SKILL.md{md}
:::

## 配套脚本：scripts/ {#scripts}

`skills/poteto-mode/scripts/` 里放的是剧本会直接调用的小工具。它们不是 skill，Agent 不会“读”它们，而是“跑”它们。这正是 [Build the Lever](/principles/build-the-lever) 原则的落地：一件反复要做、容易做错的事，写成脚本，谁都能重跑。

目录结构：

```
scripts/
├── package.json        # 包名 @cursor-skill/poteto-mode-tools，依赖只有 commander
├── bun.lock
├── bootstrap.ts        # 首次运行时自动装依赖
├── worktree-audit.sh   # Worktree cleanup 剧本用的只读审计
└── watch-pr/           # Babysit 和 Shipping 剧本用的 PR 监视器
    ├── watch-pr        # 入口（#!/usr/bin/env bun）
    ├── cli.ts          # 参数解析，组装运行时
    ├── types.ts        # 全部数据形状和判定结果的类型
    ├── github.ts       # 通过 gh CLI 和 GraphQL 读 GitHub，在边界处解析
    ├── policy.ts       # 判定逻辑：一个 PR 或一个栈现在卡在哪
    ├── render.ts       # 输出 JSON 或人读的表格
    ├── *.test.ts       # bun test 测试，fakes.test-helper.ts 提供假的 GitHub
    └── types.compile.ts# 只靠编译器检查的类型测试
```

运行环境是 Bun。`package.json` 里的 `test` 跑 `bun test watch-pr`，`typecheck` 用 `tsc --strict` 检查。

### bootstrap.ts：自动装依赖

用户装 pstack 插件时不会去跑 `bun install`，所以脚本第一次运行时得自己把依赖装上。`bootstrap.ts` 只导出一个函数 `ensureDependenciesInstalled()`，做法是：

1. 把 `package.json` 和 `bun.lock` 的内容拼起来算 SHA-256，作为“安装指纹”。
2. 如果 `node_modules/commander` 已经存在，而且 `node_modules/.poteto-mode-tools-install-key` 里记的指纹和当前一致，直接返回。
3. 否则在 `scripts/` 目录下跑 `bun install --frozen-lockfile`。失败就把输出打出来并抛错；装完了却找不到 `commander` 也抛错。
4. 把新指纹写进那个 key 文件。
5. 用同样的参数重新启动当前命令，继承标准输入输出，用子进程的退出码退出。

第 5 步重新启动，推测是为了让命令在依赖完整的新进程里从头跑一遍，避免当前进程里已有的模块解析状态干扰（推断，源码没写原因）。指纹的好处是：插件升级、锁文件变了，会自动重装；没变就零开销。

### watch-pr/：PR 监视器

[Babysit](/playbooks/babysit) 剧本规定：在 GitHub 上，PR 状态一律从 `scripts/watch-pr/watch-pr` 拿；`check` 模式加 `--status-only`。[Shipping](/playbooks/shipping) 剧本在合入一个 PR 栈时，用 `/loop` 反复跑 `watch-pr --queued-stack`，直到它报 `COMPLETE`。它只支持 GitHub，Origin 用自己的 CLI。

它回答的问题是：“这个 PR（或这个栈）现在能合吗？不能的话卡在哪？”

**三种模式**

| 模式 | 参数 | 做什么 |
|---|---|---|
| 单个 PR | 默认 | 看一个 PR，不传 `--pr` 时从当前分支推断 |
| 连通栈 | `--stack` | 根据 base 和 head 分支的关系，找出与当前 PR 相连的所有打开的 PR，从下到上排好 |
| 冻结队列 | `--queued-stack --stack-prs 101,102,103` | 按给定顺序从下到上盯着，直到全部合入 |

其他参数：`--interval`（轮询间隔，默认 60 秒）、`--sweep-interval`（全栈扫描间隔，默认 300 秒）、`--timeout`（截止时间，0 表示不限）、`--max-query-errors`（连续查询失败的容忍次数，默认 5）、`--status-only`（打一次状态表就退出）、`--allow-draft`（草稿 PR 不算合入关卡）、`--pretty`（输出人读的文字，默认是 JSON，轮询时是一行一个 JSON 的 NDJSON）。

**判定顺序**

`policy.ts` 对每个 PR 先拍一张快照：合并状态、未解决的审查线程、CI 检查。然后按固定优先级找第一个阻塞项：

1. 合并冲突
2. 未解决的审查线程
3. CI 失败（包括 GitHub 自己判定失败的情况）
4. 合入关卡：已关闭未合入、草稿、被要求修改

在栈模式下，它是“按层级优先”的：先在整个栈里找冲突，再在整个栈里找未解决线程，再找 CI 失败。这样最严重的问题先冒出来，不管它在栈的第几层。都没有阻塞，就看有没有还在跑的检查（等待），否则判为就绪。

审查线程那块还会识别 Bugbot 的评论（作者名含 `bugbot`，或作者是 `cursor` 且正文带特定标记），并按评论里的 `RUN_ID` 统计 Bugbot 跑了几轮。这个数字配合 [Bugbot 分诊](/entry/bugbot-triage) 使用。

**退出码就是结论**

| 退出码 | 含义 |
|---|---|
| 0 | 就绪（`READY`）、队列全部合入（`COMPLETE`），或 `--status-only` 的状态表 |
| 2 | 合并冲突 |
| 3 | 有未解决的审查线程 |
| 4 | CI 失败 |
| 5 | 超时 |
| 6 | 合入关卡（关闭、草稿、被要求修改） |
| 7 | 连续查询失败，超出容忍次数 |
| 64 | 命令行参数错误 |

Agent 拿到退出码就知道下一步干什么：3 就去处理评论，4 就去看 CI 日志。查询失败会按指数退避重试（间隔从 `max(interval, 60)` 秒开始翻倍，封顶 300 秒）。

**代码结构上值得看的地方**

- `types.ts` 把所有状态写成带 `kind` 字段的联合类型。比如 `ReadyPr` 里必须带一份 `proof`：可合并、零未解决线程、CI 全绿、关卡已过。类型层面就保证了“就绪”一定有证据。退出码也写进了类型，`BLOCKER` 加 `review-threads` 只能对应退出码 3。这是 [Type System Discipline](/principles/type-system-discipline) 和 [Model the Domain](/principles/model-the-domain) 的现成范例。
- `github.ts` 是唯一碰外部数据的地方，所有 `gh` 输出都在这里解析成内部类型，字段缺了直接报 `missing-key`。这是 [Boundary Discipline](/principles/boundary-discipline)。
- `cli.ts` 的 `main` 接受一个可注入的运行时（读 GitHub 的 reader、时钟、输出函数），测试时换成假的，所以轮询、超时、退避都能在测试里秒级跑完。

### worktree-audit.sh：worktree 清理前的只读审计

[Worktree cleanup](/playbooks/worktree-cleanup) 剧本的第一步就是跑它：

```bash
scripts/worktree-audit.sh -b origin/main ~/code/myrepo
```

它只读不删。删除留给剧本里需要人确认的那一步。

它从 `git worktree list` 拿到所有 worktree（跳过主 worktree），给每个算出以下几列，按大小倒序输出成表：

| 列 | 怎么算 |
|---|---|
| `SIZE` | `du -sh` |
| `AGE` | head 提交距今几天 |
| `MERGED` | head 是不是 base 的祖先。只能识别 fast-forward 或 rebase 合入，squash 合入要看 PR 列 |
| `DIRTY` | `clean`；`wip:N`（有 N 个已跟踪文件改动）；`scratch:N`（只有 N 个未跟踪文件） |
| `REMOTE` | `pushed`、`aheadN`、`no-remote`、`detached` |
| `PR` | 用 `origin pr list` 或 `gh pr list` 一次拉取你的所有 PR，按分支名匹配，如 `#123/merged` |
| `LAST_CHAT` | 在 `~/.cursor/projects/<slug>/agent-transcripts` 里用 `rg` 搜哪个对话记录提到过这个路径，取最新的日期 |
| `BUCKET` | 建议的处理方式 |

`BUCKET` 的判定顺序：

1. 有已跟踪的改动 → `hold-wip`
2. PR 还开着或是草稿 → `hold-open-pr`
3. 4 天内有对话碰过它 → `verify-recent-chat`
4. 已合入，或者有过 PR → `safe`
5. 其他 → `review`

几个细节体现了作者踩过的坑：

- base 默认依次尝试 `origin/HEAD`、`origin/main`、`origin/master`，并在 stderr 提醒你“没给 `-b`”。因为 `origin/HEAD` 是远端默认分支，不一定是 PR 合入的分支。
- 搜对话记录时，路径后面必须跟 `/` 或引号，避免 `glint-482` 误匹配到 `glint-482-r37`。
- GNU 和 BSD 的 `stat`、`date` 参数不同，脚本开头探测一次再选。
- `fetch` 失败不致命，只警告 MERGED 列可能过时。

### 原文：两个关键文件

::: details 展开 scripts/worktree-audit.sh
<<< @/upstream/skills/poteto-mode/scripts/worktree-audit.sh{bash}
:::

::: details 展开 scripts/watch-pr/types.ts
<<< @/upstream/skills/poteto-mode/scripts/watch-pr/types.ts{ts}
:::
