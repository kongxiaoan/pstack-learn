---
title: 模板与配置
---

# 提示词模板与配置示例 <Badge type="info" text="templates" />

> benny 包里 `templates/` 下的三个文件：两份自动化提示词模板，一份配置示例。安装时 Agent 把它们当参考材料，改写成交给 `/automate` 的请求和用户自己的配置文件。

## 导读

### 它解决什么问题

上线的自动化提示词有两个相互矛盾的要求：它要足够短，让操作者在 Automations 编辑器里看得懂、改得动；它又要足够严，不能漏掉“只在线程里回复”“子代理不能写 Slack”这类安全规则。

benny 的解法是：提示词只做一层很薄的“垫片”（shim），核心只有一句“读取并遵循某个已提交的 `SKILL.md`”，再加上几条无论如何都不能丢的硬规则。详细流程全在操作文件里，随包更新。

配置示例则把所有需要操作者决定的东西集中到一个 yaml 里：频道、仓库、工单系统、路由、操控、标记、状态 emoji、预算、模型。

### 在 pstack 里的位置

- [安装 benny](/benny/setup-benny) 第 2 步让操作者把 `configuration.example.yaml` 复制到包外再改；第 7 步把对应的提示词模板读一遍，当作“次要的内部参考材料”。
- 两份提示词分别指向 [`triage-issue-reports`](/benny/triage-issue-reports) 和 [`reproduce-and-fix-issues`](/benny/reproduce-and-fix-issues)。
- 用户意图的主要来源是 [`FOR_AGENTS.md`](/benny/for-agents)，模板排在它后面。

### 运作流程

1. 操作者把 yaml 复制成 `.cursor/benny/configuration.yaml`，填上真实值（密钥除外）并提交。
2. 安装 Agent 读模板，把 `{{BENNY_CONFIG_PATH}}` 等占位换成真实值，或者把配置转述进去。
3. 把整合后的意图交给 `/automate`，由它生成草稿、审查、打开编辑器。
4. 运行时，Slack 触发器把 `source_channel_id`、`message_ts`、`thread_ts` 填进提示词里的 JSON。

### 一个例子

一个配置好的分诊自动化，在编辑器里看到的提示词大概是这样（值都是虚构的）：

```text
读取并遵循 .cursor/automations/benny/skills/triage-issue-reports/SKILL.md。
配置文件：.cursor/benny/configuration.yaml
触发：#app-bugs（C0EXAMPLE01）里每条新的顶层消息。
源频道和根线程时间戳不可变。缺失或和配置不一致时，不发消息，不写工单。
不播报进度。绝不在源频道发根消息。只有协调者能发 Slack 消息，下派的 worker 只读。
判定最后一行恰好是 [benny:bug]、[benny:performance] 或 [benny:other] 之一。
```

注意它没有复制操作文件里的任何流程细节。以后 benny 包更新了分诊规则，只要合并新的 `SKILL.md` 并提交，这个提示词不用改。

### 设计上值得学的地方

1. **提示词是指针，不是副本**。上线的提示词只指向仓库里已提交的文件。改流程就是改文件、走代码审查，而不是去编辑器里改一段没有版本管理的文本。
2. **硬规则在提示词里重复一遍**。即使操作文件读失败，提示词本身也带着“不发根消息”“子代理不写 Slack”这几条底线。这是有意的冗余：最不能出错的规则放在两个地方。
3. **配置里的危险开关默认关**。`allow_source_root_posts: false`、`allow_worker_slack_writes: false`、`draft_only: true`、`owner_pings_default: false`。模型标识也故意写成 `choose-an-available-public-model-slug`，逼操作者自己从可用列表里选，而不是沿用一个可能不存在的默认值。

## 分诊提示词模板 {#triage-prompt}

### 中文译文

#### 分诊自动化提示词

> 这是给复制后的安装流程用的参考材料。在 `automate` 确认复制的包已经提交到自动化将要运行的那个仓库之后，把这份意图转述进内置 `automate` 的草稿里。

在本次运行中，读取并遵循 `.cursor/automations/benny/skills/triage-issue-reports/SKILL.md`。

配置来源。只有当这个仓库相对路径已经提交在同一个目标仓库里时，才写上它。否则转述配置的值。绝不使用插件源路径或缓存路径：

```text
{{BENNY_CONFIG_PATH}}
```

触发：

```json
{
	"source_channel_id": "{{SLACK_CHANNEL_ID}}",
	"message_ts": "{{SLACK_MESSAGE_TS}}",
	"thread_ts": "{{SLACK_THREAD_TS_OR_EMPTY}}"
}
```

创建意图应该把它描述为：配置的源 Slack 频道里的一条新的顶层报告。

源频道和根线程时间戳不可变。如果任何一个缺失，或者和配置不一致，停止，不发消息，也不写工单系统。

已提交的操作文件负责分类、附件审查、原因追溯、路由、查重、工单写入和最终判定。不发任何进度消息。绝不在源频道发根消息。

协调者是唯一发 Slack 消息的角色。任何下派的 worker（干活的代理）都必须是只读的，只返回发现，并且要收到一条明确禁止所有 Slack 写操作的指令。

用恰好一个配置的标记结束这唯一的一条判定：

```text
[benny:bug]
[benny:performance]
[benny:other]
```

bug 或性能标记后面可以加 `tracker=<URL>`。

### 英文原文

::: details 展开英文原文（templates/triage-automation-prompt.md）
<<< @/upstream/automations/benny/templates/triage-automation-prompt.md{md}
:::

## 复现提示词模板 {#reproduce-prompt}

### 中文译文

#### 复现自动化提示词

> 这是给复制后的安装流程用的参考材料。在 `automate` 确认复制的包已经提交到自动化将要运行的那个仓库之后，把这份意图转述进内置 `automate` 的草稿里。

在本次运行中，读取并遵循 `.cursor/automations/benny/skills/reproduce-and-fix-issues/SKILL.md`。

配置来源。只有当这个仓库相对路径已经提交在同一个目标仓库里时，才写上它。否则转述配置的值。绝不使用插件源路径或缓存路径：

```text
{{BENNY_CONFIG_PATH}}
```

触发：

```json
{
	"source_channel_id": "{{SLACK_CHANNEL_ID}}",
	"message_ts": "{{SLACK_MESSAGE_TS}}",
	"thread_ts": "{{SLACK_THREAD_TS_OR_EMPTY}}"
}
```

创建意图应该把它描述为：配置的源 Slack 频道里的一条新的顶层报告。它应该写明配置的仓库、默认分支、工单系统、操控适配器、功能地图和草稿 PR 能力。

源频道和根线程时间戳不可变。如果任何一个缺失，或者和配置不一致，停止，不发消息。

在这个确切的线程里，等待来自配置的分诊身份、带有配置的分诊标记的消息。只对 `[benny:bug]` 或 `[benny:performance]` 继续。

尝试复现之前，要求配置的操控适配器 skill 可用。通过真实 UI 把确切的、能区分对错的症状复现两次。验证已有的 PR 或提交，不在上面改写。只有在复现确认、并且通过了操作文件里的修复门槛之后，才尝试一次限定范围的修复。

协调者是唯一发 Slack 消息的角色。每个子代理的提示词都必须禁止 `SendSlackMessage`、`PostToSlack`、`chat.postMessage` 和其他所有 Slack 写操作。子代理只返回发现。

绝不在源频道发根消息。

### 英文原文

::: details 展开英文原文（templates/reproduce-automation-prompt.md）
<<< @/upstream/automations/benny/templates/reproduce-automation-prompt.md{md}
:::

## 配置示例 configuration.example.yaml {#configuration}

这个文件全是配置项，没有正文可译。下面按块说明每一项的含义，原文在后面。复制到包外（比如 `.cursor/benny/configuration.yaml`）再改，不要直接编辑包里的这份。

| 块 | 键 | 含义 |
|---|---|---|
| 顶层 | `schema_version` | 配置格式版本，目前是 `1` |
| `automations` | `triage_name`、`reproduce_name` | 两个自动化的名字，默认 `benny-triage`、`benny-reproduce` |
| `slack` | `source_channel_id` | 源频道 ID，报告从这里来，两个自动化都只在它的线程里回复 |
| | `operations_channel_id` | 可选的运维频道 ID，留空表示不用；复现的详细状态和证据发在这里 |
| | `triage_identity_user_id` | 分诊身份的 Slack 用户 ID；复现只信任这个身份发出的标记 |
| | `read_action`、`thread_post_action`、`file_download_action`、`operations_edit_action` | 读消息、回复线程、下载附件、编辑运维状态消息分别用哪个已配置的 Slack 操作 |
| | `prefer_cursor_actions` | 优先用 Cursor 自带的 Slack 操作 |
| | `optional_bot_token_env` | 可选的机器人 token 所在的环境变量名，只用来补很窄的能力缺口；值本身不写在 yaml 里 |
| | `allow_source_root_posts` | 是否允许在源频道发根消息，保持 `false` |
| | `allow_worker_slack_writes` | 是否允许 worker 写 Slack，保持 `false` |
| `repository` | `url`、`default_branch` | 目标仓库和默认分支 |
| | `pull_request_action` | 开草稿 PR 用的操作 |
| | `pull_request_url_format` | PR 链接格式 |
| | `draft_only` | 只开草稿 PR，`true` |
| `tracker` | `type` | 工单系统类型，示例是 `linear`，也可以是别的 |
| | `adapter_skill_name` | 工单系统适配器 skill 名 |
| | `team`、`project`、`status` | 新工单落到哪个团队、项目，用什么收件状态 |
| | `labels` | bug、性能、收件、待复现四种标签 |
| | `source_link_title` | 工单里源链接的标题 |
| | `require_compensation_action` | 要求适配器支持补偿操作（判定没发出去时撤销刚建的工单） |
| `routing` | `map_path` | 路由地图路径，见 [routing.example.md](/benny/triage-issue-reports#routing) |
| | `owner_pings_default`、`allow_feature_owner_ping`、`allow_confirmed_regression_author_ping` | 三个 @ 负责人的开关，默认全关 |
| `control` | `skill_name` | 操控 skill 名，契约见 [control-adapter.md](/benny/reproduce-and-fix-issues#control-adapter) |
| | `feature_map_path` | 功能地图路径，模板见 [feature-map.example.md](/benny/reproduce-and-fix-issues#feature-map) |
| | `environment` | 安全的测试环境 |
| | `artifact_directory`、`artifact_retention_hours` | 证据文件目录（在仓库外）和留存小时数 |
| `verdict_markers` | `bug`、`performance`、`other` | 三种判定标记字符串 |
| | `tracker_attribute` | 标记后面工单链接的属性名，即 `tracker=` |
| `status_emoji` | 八项 | 运维状态用的 Unicode 字符串：已看到、复现中、已复现、无法复现、受阻、修复中、修复失败、已开 PR |
| `budgets` | `poll_seconds` | 轮询间隔（秒） |
| | `verdict_wait_minutes` | 复现自动化等分诊判定的最长时间 |
| | `triage_follow_up_minutes`、`triage_total_minutes` | 分诊的跟进窗口和总时长 |
| | `repro_minutes` | 复现预算 |
| | `rejection_window_minutes` | 复现报告后等人驳回的时间 |
| | `fix_minutes` | 修复预算 |
| | `operations_follow_up_minutes` | 运维线程的跟进窗口 |
| `models` | `triage`、`reproduce`、`code`、`media_review` | 四个角色各用什么模型；必须从 Cursor 里实际可用的模型标识中选 |

### 英文原文

<<< @/upstream/automations/benny/templates/configuration.example.yaml{yaml}
