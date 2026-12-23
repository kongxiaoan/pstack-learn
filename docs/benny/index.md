---
title: benny 自动化包
---

# benny：Slack 问题报告自动化 <Badge type="info" text="benny" />

> pstack 随包附带的一套“休眠”自动化：在 Slack 里有人报问题时，一个 Cursor 自动化负责分诊，另一个负责复现已确认的 bug，必要时再开一个小的草稿 PR。只能跑在 Cursor 上。

## 导读

### 它解决什么问题

很多团队都有一个“报 bug 的 Slack 频道”。问题是这类频道没人维护就会烂掉：重复报告没人合并，真 bug 和功能建议混在一起，工单要么没人建，要么建了一堆重复的。更麻烦的是，就算有人愿意看，复现一个 UI bug 也很费时间，常常一句“我这边没复现”就结束了。

benny 把这件事拆成两条流水线，交给两个 Cursor 自动化（Cursor Automations）去跑：

1. **分诊**（triage）：读报告，判断是 bug、性能问题、功能请求、提问还是该转交别的团队；去工单系统查重；只有确定是新 bug 才建工单；最后在原线程里回一条判定。
2. **复现和修复**（reproduce and fix）：等分诊给出“这是 bug”的标记，再用真实 UI 把问题复现两次，录屏截图；如果已经有人在修或者已经有 PR，就改为验证那个 PR；只有在复现确认、根因清楚、改动不大时，才尝试修复并开草稿 PR。

如果不这么设计会怎样：Agent 很容易在频道里刷屏（发顶层消息、发进度播报），很容易给模糊的报告乱建工单，也很容易“读了代码就说复现了”，或者跟正在修这个 bug 的同事抢活。benny 的大部分规则都是在堵这几个口子。

### 在 pstack 里的位置

benny 不是普通的 skill。它放在 `automations/benny/`，不在 pstack 的 skill 根目录下，所以不会出现在斜杠命令列表里。它的三个 `SKILL.md` 只是“给自动化直接读的操作手册”，靠路径读取，不靠 skill 发现机制加载。

它依赖 pstack 的几个共享 skill：

- [`why`](/skills/why)：分诊和复现时追溯回归历史、看防御性代码为什么存在。
- [`tdd`](/skills/tdd)：修复阶段有便宜的本地测试时，先写失败的测试。
- [`unslop`](/skills/unslop)：判定消息、PR 描述、Slack 更新都要过一遍去 AI 腔。
- 原则：[先拆开，再串行化共享状态](/principles/separate-before-serializing-shared-state)、[减轻读者负担](/principles/minimize-reader-load)、[守住上下文窗口](/principles/guard-the-context-window)、[按可验证单元排序](/principles/sequence-verifiable-units)、[修根因](/principles/fix-root-causes)、[证明它能用](/principles/prove-it-works)。

所以安装 benny 时，要在目标仓库的 `.cursor/settings.json` 里启用 pstack，让这些依赖在项目作用域里可用。

官方指南第 7 章 [让循环自己启动](/guide/07-overnight) 讲了 benny 背后的思路：维护工作天然分成“分诊、复现、修复、验证”几个阶段，每一阶段都能叫停流水线，每一阶段都要交出证据。benny 就是这个思路的落地。它的复现和修复流程，和手动场景下的 [bug 修复剧本](/playbooks/bug-fix) 是同一套纪律：先复现，再找根因，最后用前后对比证明修好了。

注意别把两个名字搞混：benny 安装时用的 `/automate` 是 Cursor 自带的 skill，用来创建自动化；pstack 里的 [`automate-me`](/skills/automate-me) 是另一回事，它把你的工作习惯整理成一个 `-mode` skill。

### 整体流程

```text
操作者把 Cursor 指向 FOR_AGENTS.md
  │
  ├─ setup-benny：复制包 → 启用 pstack → 填配置 → 检查集成和操控适配器
  │               → 用 /automate 逐个创建 → Slack 线程安全测试 → 才允许开启
  │
  ▼
Slack 源频道出现一条新的顶层报告（两个自动化都由它触发）
  │
  ├─▶ benny-triage（分诊）
  │     1. 冻结频道和线程坐标
  │     2. 读完整线程和附件
  │     3. 追溯原因
  │     4. 分类、路由、查重
  │     5. 只对明确的新 bug 建工单
  │     6. 在原线程回一条判定，末尾带一个标记
  │            │
  │            │  [benny:bug] / [benny:performance] / [benny:other]
  │            ▼
  └─▶ benny-reproduce（复现和修复）
        1. 冻结频道和线程坐标
        2. 静默等待标记，只信配置里的分诊身份
        3. 门槛：有人在修 → 停；已有 PR 或提交 → 转去验证它
        4. 通过操控适配器在真实 UI 上复现两次
        5. 录屏、截图、只读交叉核对、媒体复核
        6. 在原线程报告复现结果
        7. 驳回窗口过后：限定范围的修复 → 前后对比证明 → 草稿 PR
```

按步骤说：

1. 操作者在 Cursor 里指向 [`FOR_AGENTS.md`](/benny/for-agents)，说明要装到哪个仓库。
2. Agent 把整个包合并到目标仓库的 `.cursor/automations/benny/`，在 `.cursor/settings.json` 启用 pstack，再按 [`setup-benny`](/benny/setup-benny) 一步步填配置、验证依赖和操控适配器。
3. 配置文件放在包外（比如 `.cursor/benny/`），这样以后刷新包不会覆盖用户的东西。
4. 用 Cursor 自带的 `/automate` 先建分诊自动化，走完编辑器交接后再建复现自动化。提示词模板见 [模板与配置](/benny/templates)。
5. 用测试报告跑一遍 Slack 线程安全检查，七项都过了才开启。
6. 运行时，两个自动化被同一条新报告触发。分诊自动化按 [`triage-issue-reports`](/benny/triage-issue-reports) 工作，最后在原线程回一条带标记的判定。
7. 复现自动化按 [`reproduce-and-fix-issues`](/benny/reproduce-and-fix-issues) 工作：只有看到可信的 `[benny:bug]` 或 `[benny:performance]` 才动手，其余情况一律静默退出。

### 一个例子

某团队做一个任务管理 Web 应用（虚构），Slack 里有个 `#app-bugs` 频道。一位产品经理发了一条顶层消息：

> 今天下午开始，在任务详情页点“导出 CSV”没反应，按钮转一下圈就恢复了，文件没下载。Chrome 131，生产环境。附截图。

分诊自动化 `benny-triage` 被触发后：

- 记下频道 ID 和这条消息的 `ts`，之后所有读写都只用这两个值。
- 看截图，确认按钮确实回到了默认态、没有下载提示。
- 顺着代码看导出按钮的处理函数，发现两天前有一个提交改了导出接口的返回格式。用 `why` 看这段历史，把“接口改动导致前端静默失败”记为假设，不当事实。
- 在工单系统里按“导出 CSV”“export”“无反应”查重，没有找到匹配。
- 判定为 bug，建一个工单，标题是“任务详情页：导出 CSV 无响应，未下载文件”，不把猜测的根因写进标题。
- 在原线程回一条：

```text
确认是 bug，已建工单。导出按钮点击后静默失败，可能和两天前导出接口的改动有关（未验证）。
[benny:bug] tracker=https://tracker.example/issue/481
```

复现自动化 `benny-reproduce` 一直在同一线程里静默等待。看到这条由分诊身份发出的标记后：

- 再读一遍线程，确认没有人说“我在修”，也没有相关 PR。
- 在运维频道开一条状态消息“复现中”。
- 读功能地图里“任务详情 → 导出”那一节，调用操控 skill 启动测试环境，用真实点击走两遍导出流程，两次都没有下载，录屏截图，再用网络请求状态做只读交叉核对，看到接口返回 500。
- 让只读的媒体复核子代理回答一个问题：“录屏里能不能看出按钮点击后没有下载？”回答是能。
- 在原线程回一条简短消息：已复现，附运维线程链接和三条以内的发现。
- 等驳回窗口（默认 10 分钟）过去，没人反驳，就进入修复：先写一个失败的测试，再做最小改动，在补丁版本上再用真实 UI 走两遍，确认能下载，冒烟测一下其他导出入口，最后开草稿 PR，并在运维线程贴出链接。

全程源频道里只多了两条线程内回复，没有任何顶层消息。

### 设计上值得学的地方

1. **线程坐标是不可变的**。两个自动化第一步都是“冻结坐标”：把频道 ID 和根消息的 `thread_ts` 存成不可变值，之后每次发消息前都要预检父消息还在不在，发完还要再读一遍确认确实落在线程里。这是 [先拆开，再串行化共享状态](/principles/separate-before-serializing-shared-state) 的直接应用。Agent 在长任务里很容易把某条回复的 `ts` 当成线程 `ts` 用，结果在频道顶层发消息。这条规则从结构上杜绝了这种错误。
2. **两个自动化之间只用一个窄契约通信**。分诊给出的只有一行标记：`[benny:bug]`、`[benny:performance]` 或 `[benny:other]`，外加可选的工单链接。复现自动化只认“配置里的分诊身份、在这个线程里、只有一个标记”这种消息。这样两个自动化可以独立替换、独立调试，也不会被别人随手写的一句“这是 bug”骗到。
3. **每一步都能叫停，而且“叫停”是默认选项**。配置不全就停，坐标对不上就停，工单系统不能回滚就不建工单，没有真实复现就不写修复，已经有人在修就不抢。原文反复说的“失败即停”（fail closed）就是这个意思：宁可什么都不做，也不做错事。

## 中文译文

### benny

benny 给你两个 Cursor 自动化，处理 Slack 里的问题报告。一个给每条报告做分诊。另一个复现已确认的 bug，可能还会准备一个小的草稿修复。

这个目录里的文件是休眠的安装和自动化源文件。它们不会作为斜杠 skill 出现。

#### 安装

1. 让 Cursor 指向 [`FOR_AGENTS.md`](/benny/for-agents)，并说明目标仓库。
2. 让安装流程把整个目录合并到目标仓库的 `.cursor/automations/benny/`。它必须保留只存在于目标位置的文件，遇到冲突要审查，不能覆盖本地修改。
3. 让安装流程在目标仓库的 `.cursor/settings.json` 里启用 pstack，用于共享依赖：

```json
{
	"plugins": {
		"pstack": { "enabled": true }
	}
}
```

4. 把用户自己的配置放在复制过去的包之外，比如 `.cursor/benny/`。参照 [`configuration.example.yaml`](/benny/templates#configuration) 和 [`feature-map.example.md`](/benny/reproduce-and-fix-issues#feature-map) 改写。
5. 在开启任何一个自动化之前，提交 `.cursor/settings.json`、`.cursor/automations/benny/`，以及所有不含密钥的配置。
6. 审查每个新的自动化草稿，或者在各自的编辑器里更新已有的自动化。然后发一条无害的测试报告，验证源频道里的每一条消息都留在原线程里。

## 英文原文

::: details 展开英文原文（automations/benny/README.md）
<<< @/upstream/automations/benny/README.md{md}
:::
