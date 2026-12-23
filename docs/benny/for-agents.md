---
title: FOR_AGENTS 意图书
---

# benny 自动化意图书 <Badge type="info" text="FOR_AGENTS.md" />

> 安装 benny 的入口文件。操作者把 Cursor 指向它，Agent 照着它把整个包装进目标仓库，再转去读 `setup-benny`。它同时是两个自动化的“需求说明”，后面会被改写进 `/automate` 的草稿。

## 导读

### 它解决什么问题

benny 不是注册好的 skill，没有斜杠命令可以敲。那人怎么启动安装？答案是这个文件：操作者在 Cursor 里说“读一下这个 `FOR_AGENTS.md`，装到某某仓库”，Agent 就有了完整的上下文。

这个文件有两个作用：

- **用户意图**。前半部分用第一人称（“我想要……”）写成，描述两个自动化的触发条件、行为、工具、产出和边界。这样写是有用意的：后面创建自动化时，Agent 要把它改写成自然语言请求交给 Cursor 自带的 `/automate`，第一人称的意图描述正好可以直接转述。
- **安装引导**。后半部分“给 Agent 看”的部分是一份短流程：问清目标仓库、合并文件、启用 pstack、用新开的 Agent 验证依赖、提醒提交，然后转去读 [`setup-benny`](/benny/setup-benny)。

如果没有它，Agent 可能会去找一个叫 benny 的斜杠 skill（找不到），或者从插件缓存路径里读文件（换台机器就失效），或者直接把操作手册的内容复制进自动化提示词（以后包更新了，提示词还是旧的）。这个文件把这几条路都堵上了。

### 在 pstack 里的位置

- 上游：pstack 的 [README](/entry/readme) 和官方指南 [第 7 章](/guide/07-overnight) 都告诉读者“把 Cursor 指向 `FOR_AGENTS.md`”。
- 下游：它让 Agent 读复制后的 [`setup-benny`](/benny/setup-benny)。`setup-benny` 第 7 步又会回头读这个文件，作为创建两个自动化时的主要意图来源。
- 总览见 [benny 总导读](/benny/)。

### 运作流程

1. 问清楚自动化跑在哪个仓库。
2. 把包含本文件的目录当作源包，整个合并到目标仓库的 `.cursor/automations/benny/`。只增不删，冲突就审查，归属不清就停下来问。
3. 确认复制后的 `FOR_AGENTS.md` 和 `skills/setup-benny/SKILL.md` 存在。
4. 在目标仓库的 `.cursor/settings.json` 里合并 `plugins.pstack.enabled: true`，保留其他设置和注释。
5. 开一个新的、以目标仓库为根的 Agent，确认 `why`、`tdd`、`unslop` 和用到的原则 skill 能在项目作用域解析到。当前会话里已经加载的、用户作用域装的都不算。
6. 提醒操作者：开启自动化前要提交哪些文件。在操作者明确要求之前，不创建也不更新任何自动化。
7. 读复制后的 `setup-benny/SKILL.md`，继续往下走。

### 一个例子

操作者在 Cursor 里输入：

```text
读一下 pstack 插件里的 automations/benny/FOR_AGENTS.md，帮我把 benny 装到 acme/taskboard-web 这个仓库。
```

Agent 会：

- 先确认目标仓库是 `acme/taskboard-web`。
- 把整个 benny 目录合并进 `acme/taskboard-web/.cursor/automations/benny/`。如果那里已经有一份旧版本，而且有人改过 `skills/triage-issue-reports/SKILL.md`，它会看 diff、合并，而不是直接覆盖。
- 在 `.cursor/settings.json` 里加上 pstack 的启用项，原来的其他插件配置不动。
- 让一个新的 Agent 在该仓库里检查 `why`、`tdd`、`unslop` 等 skill 是否可用。
- 回复操作者：“依赖检查通过。开启自动化之前，需要提交 `.cursor/settings.json`、`.cursor/automations/benny/` 和不含密钥的配置文件。要我现在开始填配置吗？”

此时它不会去建任何自动化。

### 设计上值得学的地方

1. **用户意图和操作手册分开放**。意图写在这里，用第一人称，给人看也给 `/automate` 转述；具体怎么做写在三个 `SKILL.md` 里，给自动化运行时读。意图稳定，手册可以随包更新。
2. **用户的东西永远不在包里**。配置、功能地图、路由地图、密钥都放在 `.cursor/automations/benny/` 之外。这样“刷新包”和“保护用户配置”就不会冲突，不需要靠人记得别覆盖哪个文件。
3. **验证要换一个干净的 Agent 做**。当前会话可能已经加载过这些 skill，用户作用域可能也装了 pstack，这些都会让检查“假通过”。要求“新开一个以目标仓库为根的 Agent”，检查的才是自动化运行时真正会遇到的环境。这是 [证明它能用](/principles/prove-it-works) 的一个具体做法。

## 中文译文

### benny 自动化意图

#### 我想自动化什么

我想要两个 Cursor 自动化，在同一个 Slack 问题频道里配合工作。

##### 自动化 1：分诊问题报告

- 触发：有人在我配置的源 Slack 频道里发一条新的顶层报告时，我希望这个自动化从这条报告开始运行，并记住它原始的线程坐标。
- 行为：我希望它读线程和附件，把报告归类为 bug 或性能问题、功能请求、提问或反馈，或者转交（reroute），并在路由之前追溯出可能负责的那一层。
- 工单系统：我希望它在我配置的工单系统（tracker）里查重，更新确定重复的工单，并且只为明确的新 bug 建工单。
- 工具：我希望它有 Slack 线程的读取和回复权限、我配置的工单系统集成，以及我可选的路由地图。
- 产出：我希望它在源线程里只回复一条，内容是简短的判定，加上 `[benny:bug]`、`[benny:performance]` 或 `[benny:other]`。bug 或性能标记后面可以带工单链接。
- 边界：我绝不希望这个自动化在源频道发根消息。

##### 自动化 2：复现并修复已确认的 bug

- 触发：我希望这个自动化由同一条新的顶层报告启动，或者由安装时选定的其他受支持的触发方式启动，然后在原线程里等待可信的分诊标记。
- 门槛：如果已经有人明确负责修复，我希望它停下。如果已有的 PR 或已合入的提交可能修好了这个问题，我希望它去验证，而不是做一个竞争性的改动。
- 行为：我希望它使用我配置的操控适配器（control adapter）和功能地图（feature map），通过真实 UI 把确切的症状复现两次，并采集截图、视频和只读的状态交叉核对。
- 修复：我希望它验证已有的 PR，但不在上面改写。复现确认之后，它可以尝试一次有边界的根因修复；测试成本低时用 TDD；在影响范围内做冒烟测试；只有前后对比的证明通过了，才开草稿 PR。
- 工具：我希望它有 Slack 线程的读取和回复权限、仓库和历史的访问权限、创建草稿 PR 的能力、我配置的工单系统，以及我的操控适配器。
- 产出：我希望在源线程或可选的运维线程里看到证据和验证过的结果，外加一个可选的草稿 PR。更新要简洁。
- 边界：我绝不希望这个自动化在源频道发根消息。

##### 共同规则

- 我希望源频道和根线程坐标在整次运行中都不可变。
- 我把工具类和调试类的机器人当作证据来源，不当作任务的下派对象，也不当作修复的负责人。
- 我允许子代理帮忙，但它们不能往 Slack 发消息，也不能拿到 Slack 凭据。
- 我希望整个包提交在目标仓库的 `.cursor/automations/benny/`。其中的 `SKILL.md` 文件是直接给自动化的指令，不是注册的插件 skill。
- 我希望只通过目标仓库里提交的 `.cursor/settings.json` 启用 pstack，而且只为了共享依赖，比如 `why`、`tdd`、`unslop` 和必需的原则 skill。
- 我希望每个上线的自动化提示词都直接读取它对应的、已提交的操作文件。我不要插件缓存路径，不要复制摘录，也不要靠斜杠 skill 发现。
- 我把用户自己的配置、功能地图、路由地图和密钥放在 `.cursor/automations/benny/` 之外，这样刷新包时不会覆盖它们。
- 当频道坐标、工单系统访问、操控适配器或功能地图缺失或不确定时，我希望两个自动化都失败即停（fail closed）。
- 我只要草稿 PR。不要合入，不要部署。

##### 我的配置

- 源 Slack 频道：`<频道>`
- 可选的运维频道：`<频道，或无>`
- 仓库和默认分支：`<仓库>`，`<分支>`
- 工单系统：`<类型、团队、项目、标签、收件状态>`
- 路由地图：`<路径，或无>`
- 分诊身份：`<Slack 身份>`
- 操控 skill：`<已配置的 skill 或适配器>`
- 功能地图：`<复制包之外、同一仓库内已提交的路径，或者要转述的行为>`
- 模型：`<分诊、复现、写代码、媒体复核>`
- 状态 emoji 字符串：`<已看到、复现中、已复现、受阻、修复中、失败、已开 PR>`
- 预算：`<轮询、等判定、跟进、复现、驳回、修复>`
- 可选的机器人 token 能力：`<无、文件下载、或可编辑的运维状态>`

从 [`configuration.example.yaml`](/benny/templates#configuration) 和 [`feature-map.example.md`](/benny/reproduce-and-fix-issues#feature-map) 开始。把它们复制到包外再填写，比如放在 `.cursor/benny/` 下。密钥的值放在密钥管理器或环境变量里。

#### 给 Agent 看

人通过让 Cursor 指向这个文件来进入安装流程。不要去找或调用某个被发现的 benny 斜杠 skill。

1. 问清楚哪个仓库会运行这些自动化。
2. 把包含这个 `FOR_AGENTS.md` 的目录当作源包。
3. 把整个源包合并到 `<target-repository>/.cursor/automations/benny/`。
4. 保留每一个只存在于目标位置的文件。绝不删除无关文件，绝不覆盖用户自己的配置、功能地图或路由地图。
5. 如果目标位置在源包管理的路径上已经有文件，而且内容不同，审查 diff，合并时不丢掉本地修改。如果归属不明确，停下来问，再决定是否替换。
6. 验证复制后的 `FOR_AGENTS.md` 和 `skills/setup-benny/SKILL.md` 在目标仓库里存在。
7. 直接从目标仓库读取并遵循 `.cursor/automations/benny/skills/setup-benny/SKILL.md`。

我希望你把这一项合并进目标仓库的 `.cursor/settings.json`：

```json
{
	"plugins": {
		"pstack": { "enabled": true }
	}
}
```

保留每一个无关的设置和插件。如果现有文件用的是 JSONC，保留注释和合法的 JSONC 语法。

我希望由一个以目标仓库为根、新开的 Agent 来验证。确认 pstack 的 `why`、`tdd`、`unslop`，以及 benny 用到的原则 skill，都能在项目作用域里解析到。从当前会话加载的 skill、用户作用域安装的 skill，都不算数。

如果项目作用域的插件不可用，或者任何一个共享依赖解析不到，停下来，说明哪里失败了。不要把 `.cursor/automations/benny/skills/` 加进插件清单，也不要指望它的文件出现在斜杠 skill 列表里。

告诉我：在开启任何一个自动化之前，`.cursor/settings.json`、`.cursor/automations/benny/` 和所有被引用的不含密钥的配置都必须提交。在我明确要求之前，不要创建或更新任何自动化。

首次创建时，用内置的 `/automate`，分诊用一次，复现和修复用一次。先把第一个自动化的草稿审查、批准、就绪检查和 Automations 编辑器交接全部完成，再开始第二个。

把这份意图和填好的配置转述进每一份草稿。分诊提示词必须读取并遵循 `.cursor/automations/benny/skills/triage-issue-reports/SKILL.md`。复现提示词必须读取并遵循 `.cursor/automations/benny/skills/reproduce-and-fix-issues/SKILL.md`。只有在 `/automate` 确认这些文件已经提交到自动化将要运行的那个仓库之后，才使用这些仓库相对路径。

对已有的自动化，不要用 `/automate` 去查看或更新。先验证配置，然后用复制过去的安装文件里那份简洁的字段清单，让我直接在各自的编辑器里修改。不要创建重复的自动化。

## 英文原文

::: details 展开英文原文（automations/benny/FOR_AGENTS.md）
<<< @/upstream/automations/benny/FOR_AGENTS.md{md}
:::
