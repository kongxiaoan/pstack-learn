---
title: 安装 benny
---

# 安装 benny <Badge type="info" text="setup-benny" />

> benny 的安装手册。从 `FOR_AGENTS.md` 进来后，Agent 按它把包复制进目标仓库、填配置、检查集成和操控适配器、用 `/automate` 创建两个自动化，最后做 Slack 线程安全测试。

## 导读

### 它解决什么问题

benny 要接 Slack、工单系统、代码仓库、一个能操控你应用的 skill，还要在 Cursor 里建两个自动化。任何一环配错，后果都是对外可见的：在频道里刷顶层消息、建一堆错的工单、或者声称复现了其实没复现。

这份手册的作用是把安装变成一串有检查点的步骤，每个检查点不过就停：

- 依赖没在项目作用域解析到，停。
- 必填配置有任何一项含糊，安装失败。
- 操控适配器缺任何一项能力，复现自动化保持关闭。
- 线程安全测试七项没全过，不开启正常流量。

### 在 pstack 里的位置

- 由 [`FOR_AGENTS.md`](/benny/for-agents) 引导进来，读的是复制到目标仓库之后的那一份。
- 它调用 Cursor 自带的 `/automate` skill 来创建自动化，自己不碰自动化后端。
- 它用 pstack 的 [`unslop`](/skills/unslop) 清理自动化名称、描述和提示词。
- 它要验证 [`why`](/skills/why)、[`tdd`](/skills/tdd)、[`unslop`](/skills/unslop) 和六个原则 skill 可用，因为两个运行时手册 [`triage-issue-reports`](/benny/triage-issue-reports)、[`reproduce-and-fix-issues`](/benny/reproduce-and-fix-issues) 会用到它们。
- 配置模板和提示词模板见 [模板与配置](/benny/templates)。

frontmatter 里有 `disable-model-invocation: true`，意思是模型不会自己决定加载它。实际上它根本不在 skill 根目录里，只能靠路径直接读。

### 运作流程

1. **复制包、启用 pstack**：合并文件，只增不删；改 `.cursor/settings.json`；用新开的 Agent 检查依赖。
2. **改写配置**：把 yaml 和功能地图示例复制到包外再改。
3. **填必选项**：频道、仓库、分诊身份、工单系统、操控 skill、功能地图、模型等。模型标识只用操作者实际能选到的。
4. **检查集成能力**：两个自动化分别需要哪些 Slack、工单、仓库、PR 权限。
5. **准备路由地图**（可选）：默认不 @ 负责人。
6. **验证操控适配器**：七项能力缺一项，复现自动化就不开。
7. **准备上线的自动化**：首次创建走 `/automate`，一次一个；已有的自动化给操作者一份字段清单，让他们自己去编辑器改。
8. **测试线程安全**：七项检查全部通过才开正常流量。

### 一个例子

接着 [`FOR_AGENTS`](/benny/for-agents) 页的例子。依赖检查通过后，操作者说“开始配置”。Agent 会：

- 把 `templates/configuration.example.yaml` 复制成 `.cursor/benny/configuration.yaml`，把 `feature-map.example.md` 复制成 `.cursor/benny/feature-map.md`。
- 逐项问：源频道 ID 是 `C0EXAMPLE01`，运维频道 ID 是 `C0EXAMPLE02`，分诊身份是一个专用的 Slack 机器人用户，工单系统是 Linear 的“Web 团队”，操控 skill 叫 `control-taskboard`。
- 操作者说“模型就用默认的”。Agent 不会猜一个模型标识，而是请操作者打开 Cursor 的模型选择器，从里面挑。
- 调用 `control-taskboard` 跑一次无害的检查：启动应用、确认标识、进入“任务详情”、截图、录一小段、清理。录屏这一步失败了，Agent 就告诉操作者：复现自动化暂时不能开启，分诊自动化可以先建。
- 用 `/automate` 建 `benny-triage`，等操作者在 Automations 编辑器里保存后，用测试频道发一条“测试：设置页的开关点了没反应”，逐项核对七个检查点。

### 设计上值得学的地方

1. **只走官方的创建路径**。手册明确禁止直接调用自动化后端、禁止用带草稿字段的浏览器 URL、禁止拼 Cursor 深链接。新自动化只能通过 `/automate` 的“草稿审查、批准、编辑器交接”这一条路创建。这样每个自动化在上线前都有人看过。
2. **`/automate` 能做的不重复做**。Slack 频道发现、仓库发现、集成认证、草稿审查，这些都留给 `/automate`。这份手册只负责把意图和配置准备好。职责分得清楚，两边各自升级不会互相打架。
3. **“开启”这个动作被放在最后，而且有硬门槛**。七项线程安全检查是可以逐项判定通过或不通过的，不是“看起来没问题”。这和官方指南里说的“给循环一个能判定通过或失败的条件”是一回事。

## 中文译文

### 原文 frontmatter

| 键 | 值（译文） |
|---|---|
| `name` | `setup-benny` |
| `description` | 配置 Benny，并准备它的分诊和复现自动化。在安装 Benny 时使用，或者在修改它的 Slack、工单系统、仓库、路由、操控、模型或预算设置时使用。 |
| `disable-model-invocation` | `true`（不允许模型自行调用） |

### 安装 Benny

Benny 是 pstack 里的一个休眠的自动化包。插件清单只暴露 pstack 正常的 skill 根目录；这个文件和两个操作文件都不是斜杠 skill。

人通过让 Cursor 指向包里的 `FOR_AGENTS.md` 进入安装流程。引导流程先把整个包复制进目标仓库，然后直接读取 `.cursor/automations/benny/skills/setup-benny/SKILL.md` 这个位置上的本文件。

Benny 需要外部配置和两个上线运行的 Cursor 自动化。

在用户明确要求之前，不要创建或更新自动化。绝不把密钥的值放进插件文件、提示词或已提交的配置里。

#### 1. 复制包，启用共享的 pstack skill

在询问 Benny 配置之前、调用内置 `/automate` skill 之前，先做这一步。

问清楚哪个仓库会运行这些自动化。源包是包含 `FOR_AGENTS.md` 的目录。目标位置是 `<target-repository>/.cursor/automations/benny/`。

把整个源包合并到目标位置：

1. 目标位置不存在时，创建它。
2. 把每个源文件复制到相同的相对路径。
3. 保留只存在于目标位置的文件。安装或刷新时绝不删除无关文件。
4. 用户自己的配置、功能地图和路由地图放在目标位置之外。绝不覆盖它们。
5. 当一个已存在的、由源包管理的文件内容不同时，检查 diff，合并时不丢掉本地修改。如果归属不明确，停下来问，再决定是否替换。
6. 验证目标位置包含 `FOR_AGENTS.md`、本安装文件、两个操作文件、它们的 references，以及模板。

如果本文件已经是从目标位置读的，就当复制已经完成，跑同样的验证后再继续。

把 pstack 加进目标仓库的 `.cursor/settings.json`。如果这个文件或 `.cursor` 目录不存在，就创建。

把这一项合并进现有的 JSON 或 JSONC：

```json
{
	"plugins": {
		"pstack": { "enabled": true }
	}
}
```

保留每一个无关的顶层设置和其他每一个插件条目。如果 `plugins.pstack` 已经存在，只改它的 `enabled` 值。如果文件用的是 JSONC，保留注释和合法的 JSONC 语法。改完之后校验这个文件。

重新加载目标项目，或者开一个以目标仓库为根的新 Agent。验证下面这些共享的 pstack skill 能从项目作用域解析到：

- `why`
- `tdd`
- `unslop`
- `principle-separate-before-serializing-shared-state`
- `principle-minimize-reader-load`
- `principle-guard-the-context-window`
- `principle-sequence-verifiable-units`
- `principle-fix-root-causes`
- `principle-prove-it-works`

从当前会话加载的 skill、用户作用域的插件，都不算数。这项检查必须证明：目标仓库里的一个新 Agent 是通过项目设置拿到 pstack 的。

如果项目作用域的插件安装不可用，或者任何一个共享依赖解析不到，停下来，说明失败原因。

Benny 的文件直接从 `.cursor/automations/benny/` 读取。不要把这个目录加进插件清单，也不要指望它的 `SKILL.md` 文件出现在斜杠 skill 列表里。

告诉用户：在开启任何一个自动化之前，`.cursor/settings.json`、`.cursor/automations/benny/` 和所有被引用的不含密钥的配置都必须提交。除非用户要求，不要替他们提交。

这项检查通过之后，上线的自动化提示词可以通过稳定的仓库相对路径读取已提交的操作文件。提示词里不能嵌入插件缓存路径，也不能复制文件内容。

#### 2. 改写配置

打开这些复制过来的示例：

- `../../templates/configuration.example.yaml`
- `../reproduce-and-fix-issues/references/feature-map.example.md`

在 `.cursor/automations/benny/` 之外创建用户自己的副本。这些是配置文件，不是包文件。示例位置：

- 项目配置，比如 `.cursor/benny/configuration.yaml`
- 项目功能地图，比如 `.cursor/benny/feature-map.md`
- 项目路由地图，比如 `.cursor/benny/routing.md`
- 用户配置，比如 `~/.config/benny/configuration.yaml`
- 用户功能地图，比如 `~/.config/benny/feature-map.md`

自动化可能复现的每个面向用户的功能，都在功能地图里填一节。保持用户视角。不要把实现细节或当前的代码路径固化在地图里。

不要编辑复制过来的示例。刷新包时，源包管理的文件可能在冲突审查后被更新，但绝不能碰用户自己的副本。

当自动化的新检出（checkout）需要读取某个文件时，优先用目标仓库里已提交、不含密钥的文件。否则把需要的值转述进上线的提示词。只有在内置 `/automate` skill 确认某个文件已经提交到自动化运行的那个仓库之后，才引用这个仓库文件。

已提交的包文件和配置文件，用稳定的仓库相对路径引用。上线的自动化绝不引用插件源目录或插件缓存路径。

#### 3. 填写必选项

询问或确认：

- 源 Slack 频道 ID
- 可选的运维频道或状态频道 ID
- 仓库 URL 和默认分支
- 分诊身份或 Slack 用户 ID
- 工单系统类型、团队、项目、标签和收件状态
- 工单系统适配器 skill 或 MCP 操作
- 可选的路由地图路径
- 必需的操控 skill 名称
- 必需的面向用户的功能地图路径
- 状态 emoji 字符串
- PR URL 格式
- 轮询和工作量预算
- 分诊、复现、写代码和媒体复核各用的模型标识

只使用用户的 Cursor 模型选择器或支持的模型列表里显示为可用的模型标识。不要猜标识，也不要沿用某个私有的默认值。

源频道、分诊身份、仓库、工单系统适配器、操控 skill 和功能地图必须是明确的。任何一项必填值仍然含糊，安装就判为失败。

在保存之前，用 pstack 的 `unslop` skill 处理最终的自动化名称、描述和提示词垫片（prompt shim）。

#### 4. 检查集成能力

分诊自动化需要：

- 对配置的源 Slack 频道及其线程的读取权限
- 在该频道里回复线程的权限
- 报告带媒体时，附件元数据和文件下载权限
- 通过配置的工单系统适配器进行搜索、读取、创建和更新的权限

复现自动化需要：

- 对源线程的读取权限
- 在源频道里回复线程的权限
- 可选：在配置的运维频道里发消息和编辑消息的权限
- 仓库读取和历史访问权限
- 一个能开草稿 PR 的 PR 操作
- 配置的操控适配器 skill

读取和发消息优先用配置好的 Cursor Slack 操作。可选的 `BENNY_SLACK_BOT_TOKEN` 可以补一个很窄的缺口，比如编辑某一条运维状态消息，或者下载一个附件。它的值存在密钥管理器或环境变量里，不要写进 YAML。

不要使用没有文档的集成接口。

#### 5. 准备路由地图

如果用户想要转交或 @ 负责人：

1. 把 `../triage-issue-reports/references/routing.example.md` 复制到 `.cursor/automations/benny/` 之外。
2. 把每个占位符换成公开的或组织内部的值。
3. 默认关闭 @ 负责人。
4. 只允许 @ 配置好的功能负责人，或者确认过的可能引入回归的作者。

如果没有配置路由地图，分诊可以给报告分类，但不能猜目的地或负责人。

#### 6. 验证操控适配器

读 `../reproduce-and-fix-issues/references/control-adapter.md` 和用户填好的功能地图。

确认指定的 skill 能做到：

- 启动目标应用
- 通过真实 UI 进入每个已映射的功能
- 通过声明过的适配器操作来演练已映射的状态
- 检查状态，但不强行制造结果
- 截图
- 开始和停止录屏
- 清理它的进程和临时数据

如果缺任何一项能力，让复现自动化保持关闭。它必须失败即停（fail closed），而不是声称做了一次其实没做的复现。

#### 7. 准备上线的自动化

问清楚这是首次创建，还是配置已有的自动化。

两条路都先读复制过来的包里的 `../../FOR_AGENTS.md`，把它当作用户意图的主要来源。用它理解两个触发条件、工具、指令、产出和共同规则。

##### 首次创建

一次只建一个自动化。

对每个自动化：

1. 把对应的复制过来的提示词模板读一遍，当作次要的内部参考材料。
2. 把 `FOR_AGENTS.md`、填好的 Benny 配置和模板的意图，整合成一份完整的自然语言请求。
3. 让上线的提示词去读取并遵循 `.cursor/automations/benny/` 下它对应的那个已提交的操作文件，路径要精确。
4. 用稳定的仓库相对路径，不用插件源路径或缓存路径。不要把操作文件的内容复制进上线的提示词。
5. 读取并遵循内置的 `automate` skill。
6. 让 `automate` 去发现 Slack 频道、仓库和已连接的集成。
7. 让 `automate` 确认复制过来的包和所有被引用的配置文件，已经提交在自动化将要运行的同一个仓库里。
8. 让 `automate` 展示它的草稿表格、取得批准、询问是否就绪，并打开 Automations 编辑器。
9. 先完成这个自动化的编辑器交接，再开始下一个。

用配置填好下面这份完整的分诊意图，交给 `automate`：

- 名称 `benny-triage`。
- 每次运行都读取并遵循 `.cursor/automations/benny/skills/triage-issue-reports/SKILL.md`。
- 在配置的源 Slack 频道里，每出现一条新的顶层报告就触发。
- 读取触发它的线程，只在这个线程里回复。
- 使用配置的工单系统集成。
- 分类、检查证据、追溯原因、查重，只为明确的新 bug 建工单。
- 用一条只在线程里的判定收尾，带上配置的 `[benny:bug]`、`[benny:performance]` 或 `[benny:other]` 标记，以及可选的工单链接。
- 绝不在源频道发根消息。

分诊自动化的编辑器交接完成后，再把这份完整的复现和修复意图交给 `automate`：

- 名称 `benny-reproduce`。
- 每次运行都读取并遵循 `.cursor/automations/benny/skills/reproduce-and-fix-issues/SKILL.md`。
- 由配置的源 Slack 频道里同样的新顶层报告触发。
- 使用配置的仓库和默认分支。
- 读取源线程，只在这个线程里回复。
- 包含 PR 创建能力，以及配置的工单系统、操控适配器和功能地图要求。转述功能地图里的用户路径和状态，除非 `automate` 确认同一仓库里有一个符合条件的已提交文件。
- 在行动之前等待一个可信的分诊标记。
- 通过已映射的真实 UI 把确切的症状复现两次，并采集证据。
- 验证已有的修复，不在上面改写。
- 只有在复现确认之后，才尝试一次可选的、有边界的修复，然后在证明和检查都通过时开草稿 PR。
- 绝不在源频道发根消息。

`automate` 负责的 Slack、仓库、集成、完整性、认证、草稿审查、批准、就绪和编辑器交接工作，不要重复做。

##### 已有的自动化

内置的 `automate` skill 只能用来创建。不要用它查找、查看或更新已有的自动化。

先完成配置、路由、操控适配器和功能地图的验证。然后把下面这份简洁的编辑器清单交给用户。

对已有的分诊自动化，更新：

- 名称和描述
- 读取 `.cursor/automations/benny/skills/triage-issue-reports/SKILL.md` 的直接指令
- 新顶层 Slack 报告的触发器和源频道
- Slack 线程读取和回复能力
- 工单系统集成
- 转述后的分诊指令、只在线程内回复的规则，以及 Benny 判定标记

对已有的复现自动化，更新：

- 名称和描述
- 读取 `.cursor/automations/benny/skills/reproduce-and-fix-issues/SKILL.md` 的直接指令
- 匹配的 Slack 触发器和源频道
- 仓库和默认分支
- Slack 线程读取和回复能力
- PR 操作
- 工单系统、操控适配器和功能地图的要求
- 转述后的等待标记、证据、验证和有边界修复的指令

请用户直接在各自的 Automations 编辑器里更新每个已有的自动化。不要创建替代品或重复的自动化。

##### 创建的边界

绝不调用直接的自动化后端服务或后端自动化工具。绝不使用携带草稿字段的浏览器 URL。绝不构造或打开 Cursor 协议深链接。对新自动化，唯一的完成路径是内置 `automate` skill 经过审查的 Automations 编辑器交接。

编辑器保存之后，要等线程安全测试通过，才能开启任何一个自动化。

#### 8. 测试线程安全

用一个测试频道，或者一条无害的测试报告。

测试之前，确认目标仓库的 `.cursor/settings.json`、`.cursor/automations/benny/` 和每个被引用的不含密钥的配置文件，都已经提交到自动化检出所用的那个分支上。确认两个上线的提示词都指向各自精确的、已提交的操作文件。任何一项检查失败，就停下。告诉用户这个自动化暂时还不能开启。

验证：

1. 分诊记下根消息的 `thread_ts`，并且只以回复的形式发一条判定。
2. 判定里只含一个配置的标记。
3. 复现只接受来自配置的分诊身份的标记。
4. 复现保持同样不可变的源坐标。
5. 源频道里没有出现根消息。
6. 下派的 worker（干活的代理）不能使用任何 Slack 写操作。
7. 坐标缺失、父消息被删除或预检失败时，不发任何消息，也不建任何工单。

七项检查全部通过后，才开启正常流量。

## 英文原文

::: details 展开英文原文（automations/benny/skills/setup-benny/SKILL.md）
<<< @/upstream/automations/benny/skills/setup-benny/SKILL.md{md}
:::
