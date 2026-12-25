# 土豆姐的 pstack：写作与翻译守则

这个站把 cursor/plugins 仓库里的 pstack 插件（快照在 `docs/upstream/`，MIT 许可）讲给中文读者。读者是国内的工程师，想学这套 Agent 工作流是怎么设计的。站点用 VitePress 1.6.4，源文件在 `docs/`。

## 每个页面的结构

```md
---
title: <中文短标题>
---

# <中文标题> <Badge type="info" text="原名，如 arena" />

> 一两句话：它是什么，什么时候用。

## 导读

用自己的话讲清楚：
- 它解决什么真实问题（不写它就会出什么事）
- 在 pstack 里的位置：谁调用它，它又调用谁（链接到站内其他页面）
- 运作流程，按步骤讲
- 至少一个具体例子：一个虚构但真实感强的场景，写出用户会怎么输入、Agent 会怎么做、产出长什么样
- 设计上值得学的地方，一到三条，说具体，不说空话

## 中文译文

完整翻译原文，一句不漏，不增不删，保留原有的标题层级、编号、列表、表格、代码块。

## 英文原文

::: details 展开英文原文（skills/arena/SKILL.md）
<<< @/upstream/skills/arena/SKILL.md{md}
:::
```

- 英文原文**不要手抄**，只用上面的 `<<< @/upstream/<相对 pstack 根目录的路径>{md}` 导入，构建时自动嵌入原文件。
- 一个 skill 带 `references/` 文件的，在同一页里给每个 reference 加一节 `## reference：<文件名>`，各自带译文和原文导入。
- frontmatter 只放 `title`。原文的 frontmatter（name / description 等）要在译文里翻译出来，用一个小表格或列表呈现，description 尤其要译，因为它决定 Agent 什么时候加载这个 skill。

## 翻译风格（最重要）

像一位资深中国工程师给同事讲这份文档，而不是机器翻译。

- 短句。一句一个意思。英文长句拆开说。
- 用中文的语序和思路。不要“被……所……”、“对于……来说”、“进行……操作”、“……的一个……”这种翻译腔。
- 不要 AI 腔：不用“赋能”“抓手”“闭环”“值得注意的是”“至关重要”“深入探讨”“无缝”“助力”“全方位”“不仅……而且……”这类词，不用感叹号，不加 emoji。
- 祈使句照样译成祈使句：“Read X in full” 译“完整读一遍 X”，不要译成“建议您阅读”。
- 意思必须准确。原文的限定词（only、never、at most、unless、before）一个都不能丢，这些就是规则本身。拿不准的词，第一次出现时在括号里留英文。
- 代码、命令、文件名、路径、skill 名、模型名、工具名（Task、todolist、gh）、frontmatter 键保持英文，用反引号包起来。
- 原文里的超链接：链接文字翻译，链接目标改成站内对应页面（见下方路径表）；站内没有的，改成指向 `https://github.com/cursor/plugins/blob/main/pstack/<路径>` 的绝对链接。

## 术语表（全站统一）

| 英文 | 中文 |
|---|---|
| skill | skill（不译） |
| leaf skill | 叶子 skill |
| playbook | 剧本 |
| principle | 原则 |
| subagent | 子代理 |
| delegate | 下派的子代理（名词）／下派（动词） |
| runner（跑 /poteto-mode 的那个会话） | 主会话 |
| operator | 操作者（就是使用 pstack 的那个人） |
| worker | worker（首次出现注“干活的代理”） |
| brief / kickoff | 任务说明／启动指令 |
| bar | 验收标准 |
| verify / verification | 验证 |
| repro / reproduce | 复现 |
| root cause | 根因 |
| fan out | 并行铺开 |
| arena | arena（擂台） |
| swarm | swarm（蜂群） |
| cross-judge | 交叉裁判 |
| graft | 嫁接 |
| rubric | 评分标准 |
| slop | 糙活（AI 堆出来的低质量代码或文字） |
| unslop | 去 AI 腔 |
| land / ship | 合入／上线 |
| stack（PR stack） | PR 栈 |
| babysit | 盯 PR |
| hillclimb | 爬坡 |
| head | head 提交 |
| blast radius | 影响范围 |
| drift | 跑偏 |
| surface（UI/CLI 等运行环境） | 运行面 |
| control surface / control skill | 操控面／操控 skill |
| harness | 宿主（Cursor、Claude Code 这类跑 Agent 的程序） |
| worktree | worktree |
| context window | 上下文窗口 |
| reasoning budget / effort | 推理预算／推理档位 |
| todolist | todo 列表 |
| model slug | 模型标识 |
| seat（panel seat） | 评审席位 |

## 站内页面路径表

- 入口 `docs/entry/`：`poteto-mode.md`、`readme.md`（README 译文）、`harness-claude-code.md`、`bugbot-triage.md`
- 代理 `docs/agents/`：`poteto-agent.md`、`worker.md`、`comment-sicko.md`
- 剧本 `docs/playbooks/<文件名同原文>.md`，如 `bug-fix.md`
- 原则 `docs/principles/<去掉 principle- 前缀>.md`，如 `laziness-protocol.md`，外加 `index.md` 总览
- 工具 skill `docs/skills/<skill 名>.md`
- 官方指南 `docs/guide/<文件名同原文>.md`，`docs/guide/index.md` 对应原文 `docs/guide/README.md`；图片已在 `docs/guide/images/`
- benny 自动化 `docs/benny/`
- 站内链接用不带 `.md` 的绝对路径，如 `/playbooks/bug-fix`、`/skills/arena`。

## VitePress 注意事项

- 正文里出现的 `<名字>`、`{{ }}` 这类尖括号或花括号，不在反引号里会被当成 Vue 模板而构建失败。一律放进反引号。
- 写完你负责的页面后，在 `pstack-learn` 根目录跑 `npx vitepress build docs`，确认没有报错。别人的页面报错不用管，只修自己的。
- 只写你负责的文件，不要改 `docs/.vitepress/`、`docs/upstream/`、`BRIEF.md`。
