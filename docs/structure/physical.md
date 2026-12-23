---
title: 物理结构
---

# 物理结构：文件都放在哪

> pstack 几乎全是 Markdown。真正的“程序”只有三四个脚本，其余都是写给 Agent 看的说明书。读懂目录结构，就读懂了一半的设计。

## 目录总览

```text
pstack/
├── plugin.json               插件清单（通用格式）
├── .cursor-plugin/
│   └── plugin.json           插件清单（Cursor 格式，多了 logo、skills、agents 路径）
├── README.md                 给人看的介绍
├── LICENSE                   MIT
├── agents/                   子代理定义，2 个
│   ├── poteto-agent.md       干活的子代理
│   └── comment-sicko.md      专门挑注释毛病的子代理
├── skills/                   60 个 skill，每个一个文件夹
│   ├── poteto-mode/          入口
│   │   ├── SKILL.md          路由规则（110 行）
│   │   ├── worker.md         所有子代理的守则
│   │   ├── playbooks/        22 个剧本
│   │   ├── references/       bugbot-triage.md
│   │   └── scripts/          watch-pr、worktree-audit.sh、bootstrap.ts
│   ├── principle-*/          24 条原则，每条一个文件夹
│   ├── arena/ swarm/ …       35 个工具 skill
│   └── statechart/           唯一带大型代码的 skill（TLA+ / Lean 可视化）
├── docs/
│   ├── guide/                官方教程 11 篇 + 6 张配图
│   └── harness/
│       └── claude-code.md    Cursor 写法到 Claude Code 写法的对照表
├── automations/
│   └── benny/                Slack 问题报告自动分诊的示例，不会出现在 / 菜单里
└── assets/
    └── logo.png
```

有两点可以先记住：

1. **所有 skill 都平铺在 `skills/` 下面。** 原则、工具、入口没有分子目录，靠名字前缀区分（`principle-` 开头的是原则）。这样宿主加载时不用关心层级，引用时也只需要写 `../<名字>/SKILL.md`。
2. **剧本不是 skill。** 它们放在 `poteto-mode/playbooks/` 里，是入口 skill 的附件，不会出现在 skill 列表中，只能由 `poteto-mode` 打开。

## 两份插件清单

根目录的 `plugin.json` 用的是通用的 agent-plugins 格式（有 `$schema`）。`.cursor-plugin/plugin.json` 是 Cursor 读的版本，多了几个字段：

```json
{
  "displayName": "pstack",
  "logo": "assets/logo.png",
  "category": "developer-tools",
  "tags": ["workflow", "principles", "review", "planning"],
  "skills": "./skills/",
  "agents": "./agents/"
}
```

`skills` 和 `agents` 两个字段告诉 Cursor 去哪里找 skill 和子代理定义。版本号两边保持一致，当前是 `0.15.51`。这个版本号还有一个用处：子代理找不到入口文件时，会在磁盘上搜索，搜到多份就取 `version` 最高的那份，见 [poteto-agent](/agents/poteto-agent)。

## 一个 skill 长什么样

最小的 skill 就是一个文件夹加一份 `SKILL.md`。以 [arena](/skills/arena) 为例：

```md
---
name: arena
description: "Spawn N parallel candidates at the same task, pick a base,
  graft the strongest parts of the losers into it. Use for /arena, ..."
disable-model-invocation: true
---

# Arena

Open a todolist with one entry per phase ...
```

frontmatter 里每个键的作用：

| 键 | 作用 | 在 pstack 里的用法 |
|---|---|---|
| `name` | skill 的名字，也是斜杠命令名 | 和文件夹同名 |
| `description` | 宿主放进 Agent 的 skill 列表，Agent 靠它判断要不要加载 | 原则类都以 “Apply when…” 开头，写的是**什么时候用**，不是“这是什么” |
| `disable-model-invocation` | 设为 `true` 时，Agent 不会自己加载它，只能由人输入 `/名字` 或别的 skill 指名调用 | 60 个 skill 里有 59 个设了 `true`，只有 `setup-pstack` 没设 |
| `icon`、`color` | 在 Cursor 菜单里的图标和颜色 | 只有 `poteto-mode` 用了（皇冠、黄色） |

**为什么几乎全部关掉自动加载？** 因为 pstack 想让入口 `poteto-mode` 来决定什么时候用什么，而不是让 Agent 看着描述自己挑。这样流程可控。代价是 Agent 在 skill 列表里看不到它们，所以入口文件开头专门写了一句“其他 skill 都在 `../<name>/SKILL.md`”，告诉 Agent 去哪里找。

带附件的 skill 会多出两类子目录：

- `references/`：较长的参考资料，主文件里写“需要时去读 references/xxx.md”。比如 [poteto-help](/skills/poteto-help) 的提问技巧和配方、[typescript-best-practices](/skills/typescript-best-practices) 的代码模式。
- `scripts/`：可以直接运行的脚本。

## 子代理定义

`agents/` 下每个文件定义一种子代理，格式和 skill 类似：

```md
---
name: poteto-agent
description: Delegate subagent for code-writing and helper tasks ...
is_background: true
model: claude-opus-5-5-xhigh-fast
---

# Poteto subagent

You are operating as poteto-mode's full agent style. ...
```

- `description` 是写给**派它的那个会话**看的，说明什么时候该派它、不该怎么用它。
- 正文是子代理启动后收到的指令。
- `is_background` 让它默认在后台跑。
- `model` 指定默认模型。注意这里写的是 Cursor 的模型标识，在 Claude Code 里不能直接用，要在派子代理时显式覆盖，见 [Claude Code 适配](/entry/harness-claude-code)。

[comment-sicko](/agents/comment-sicko) 是另一个子代理，人设是“痛恨注释的怪人”，专门在评审前把多余的注释挑出来，由 [no-comments](/skills/no-comments) 调用。

## 脚本：真正会执行的代码

pstack 里会被执行的代码不多，每一份都对应一个“靠文字规则做不稳”的环节：

| 脚本 | 位置 | 做什么 | 谁用 |
|---|---|---|---|
| `watch-pr` | `poteto-mode/scripts/watch-pr/` | 用 `gh` 轮询 PR 或整个 PR 栈的 CI 和评审状态，给出“能不能合、在等什么”的结论 | [babysit](/playbooks/babysit)、[shipping](/playbooks/shipping) 剧本 |
| `worktree-audit.sh` | `poteto-mode/scripts/` | 只读地盘点所有 git worktree：大小、是否已合并、有没有未提交改动、对应 PR 状态，建议哪些可以清理。从不删除任何东西 | [worktree-cleanup](/playbooks/worktree-cleanup) 剧本 |
| `bootstrap.ts` | `poteto-mode/scripts/` | 检查依赖是否装好（用 `package.json` 和 `bun.lock` 的哈希做 key），没装就装 | `watch-pr` 启动时调用 |
| `log.sh` | `show-me-your-work/scripts/` | 往决策日志（TSV）里追加一行，自动清掉制表符和换行，还会给 `=`、`+`、`-`、`@` 开头的单元格加引号，防止在表格软件里被当成公式执行 | [show-me-your-work](/skills/show-me-your-work) |
| statechart 工具链 | `statechart/scripts/` | 用 TLC 检查 TLA+ 模型、读 Lean 4 证明，再画成 Mermaid 图；带大量测试语料 | [statechart](/skills/statechart) |

`watch-pr` 是用 Bun 跑的 TypeScript，分成 `cli.ts`（参数解析）、`github.ts`（读 GitHub）、`policy.ts`（判断逻辑）、`render.ts`（输出），每部分都有测试。判断“PR 能不能合”这件事规则很多，作者没有把它写成一大段文字让 Agent 自己判断，而是写成了有测试的代码。这正是 [encode-lessons-in-structure](/principles/encode-lessons-in-structure) 这条原则的做法。

## 同一份源码，两个宿主

pstack 同时支持 Cursor 和 Claude Code，但两边的工具名、路径、模型标识都不一样。作者的做法是：

1. **源码只写一份，按 Cursor 的写法写。** 比如派子代理写 `Task`，模型写 `claude-opus-5-5-xhigh-fast`，配置文件写 `~/.cursor/rules/pstack-models.mdc`。
2. **另写一份对照表** `docs/harness/claude-code.md`，告诉在 Claude Code 里跑的 Agent：看到 `Task` 就用 `Agent` 工具，看到 `.mdc` 规则就去找 `CLAUDE.md`，碰到 Cursor 独有的功能（Bugbot、Automations）就写一行“已跳过”然后继续。全文译文见 [Claude Code 适配](/entry/harness-claude-code)。
3. **用脚本生成 Claude Code 版本。** 仓库根目录的 `scripts/generate-pstack-harness-trees.mjs` 会把 `skills/`、`agents/`、`docs/guide/`、`README.md` 等复制到 `harness/pstack/claude-code/`，加上 Claude Code 需要的 `.claude-plugin/` 清单。`automations/` 和 `assets/` 不复制，指向它们的相对链接会改成 GitHub 上的绝对链接。CI 会检查生成的副本是不是最新的，过期就失败。

这样维护者只改一处，两个宿主的用户都能拿到更新。

## 在 Claude Code 里装上以后

安装命令：

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

装好后要注意两点：

- 所有命令都带插件前缀：`/poteto-mode` 变成 `/pstack:poteto-mode`，子代理 `poteto-agent` 变成 `pstack:poteto-agent`。
- 第三方插件市场默认不自动更新，pstack 会停在你安装时的版本。要更新可以手动跑 `claude plugin update pstack@cursor-plugins`，或者在 `/plugin` 里打开自动更新。

## 小结

| 你看到的 | 它是什么 |
|---|---|
| `skills/poteto-mode/SKILL.md` | 入口，路由规则 |
| `skills/poteto-mode/playbooks/*.md` | 剧本，只能经入口打开 |
| `skills/principle-*/SKILL.md` | 原则，入口里只有一句话索引，用到才读 |
| `skills/<其他>/SKILL.md` | 工具 skill，由剧本或入口指名调用 |
| `skills/poteto-mode/worker.md` | 给所有子代理的守则 |
| `agents/*.md` | 子代理定义 |
| `*/scripts/` | 把容易出错的判断写成了代码 |
| `docs/harness/claude-code.md` | 跨宿主的对照表 |

下一篇 [架构设计](/structure/architecture) 讲这些文件在运行时是怎么配合的。
