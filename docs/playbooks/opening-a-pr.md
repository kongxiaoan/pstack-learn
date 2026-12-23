---
title: 开 PR
---

# 开 PR <Badge type="info" text="opening-a-pr" />

> 从小而有序的提交开一个可审查的 PR：约定式提交标题，简报式正文。几乎所有剧本最后都调用它。

## 导读

### 它解决什么问题

PR 是 Agent 工作的最终交付面，也是人最先看到的东西。Agent 开的 PR 常见问题：一个巨大的提交混着无关改动；标题写成 “Update files”；正文要么空着，要么是三屏长的改动流水账；默认开成草稿，没人知道该不该看。

这个剧本把 PR 的形状固定下来：在干净的 worktree 里做，rebase 成小提交，提交前去糙活，标题用 `type(scope): subject` 并尽量点名真实的符号，正文 40 行以内、按固定的六个标题组织，直接开成 ready 状态。

### 在 pstack 里的位置

- 这是 pstack 的“收尾剧本”。[修 bug](/playbooks/bug-fix)、[性能问题](/playbooks/perf-issue)、[爬坡](/playbooks/hillclimb)、[新功能](/playbooks/feature)、[重构](/playbooks/refactoring)、[视觉一致](/playbooks/visual-parity)、[编写 skill](/playbooks/authoring-a-skill) 最后一步都是它；[自动驾驶（全程）](/playbooks/autopilot-full) 的每个 owner 也按它开 PR。
- 提交前跑 `cursor-team-kit` 里的 `/deslop`（poteto-mode 的不可妥协条款里也有这条）。
- PR 正文是文档，按 [`technical-writing`](/skills/technical-writing) 写；`## Why` 要以目标开头（poteto-mode 要求）。
- 开 PR 不等于开始盯 PR。要跟进 CI 和评论，另外走 [盯 PR](/playbooks/babysit)。

### 运作流程

1. 在从 trunk 拉出的 worktree 里工作，无关改动不进来。
2. rebase 成小的、可以单独落地的提交。
3. 提交前对 diff 跑 `/deslop`。
4. 标题 `type(scope): subject`；正文按 `## Why`、`## What changed`、`## Scope`、`## Tradeoffs`、`## Blast Radius`、`## Verification` 的顺序，空的删掉，40 行以内。
5. 后续工作按 base 分支叠成 PR 栈。
6. 以 ready 状态开 PR。

### 例子

修 bug 剧本走到最后一步，Agent 在 `worktree/fix-stale-settings` 上有两个提交。它先跑 `/deslop`，删掉了子代理留下的两行调试日志和一个多余的 `// handle edge case` 注释。然后执行：

```bash
gh pr create \
  --title "fix(settingsStore): ignore stale sync responses" \
  --body-file /tmp/pr-body.md
```

正文大致是：

```md
## Why
切换深色主题后刷新，约 30% 概率回到浅色。目标是让本地写入不被旧的同步响应覆盖。

## What changed
- `syncSettings` 的响应带上 `version`，`settingsStore` 忽略比本地旧的版本。
- 新增一个模拟“旧响应晚到”的测试，先于修复提交。

## Blast Radius
所有读取用户设置的页面。服务端不需要改，`version` 字段已存在。

## Verification
修复前脚本复现 6/20，修复后 0/50。日志见下方。
```

`## Scope` 和 `## Tradeoffs` 没有内容，直接删掉。PR 开成 ready，不是 draft。Agent 不会因此自动开始盯 PR。

### 值得学的地方

- **固定的标题顺序。** 审查者每次都在同一个位置找“为什么”和“怎么验证的”。`## Tradeoffs` 只写审查者会问到的被否决方案，不写所有想过的东西。
- **标题点名真实符号。** `fix(settingsStore)` 比 `fix(settings)` 更容易在 `git log` 里搜到。
- **开 PR 和盯 PR 分开。** 职责单一，每个剧本只管一件事，调用方自己决定要不要接着盯。

## 中文译文

### 开 PR

在其他每个剧本的最后调用。

在一个从 trunk 拉出的 git worktree 里工作，无关的工作不要放进来。rebase 成小的、可以落地的提交。提交前对 diff 跑 `cursor-team-kit` 里的 `/deslop`。

标题：`type(scope): subject`，有真实符号承载这次改动时，点出它的名字。正文：一份一分钟能读完的简报，不超过 40 行，按顺序使用这些 `##` 标题，空的就去掉：`## Why`、`## What changed`、`## Scope`、`## Tradeoffs`（只写审查者否则会来问的被否决方案）、`## Blast Radius`、`## Verification`。

后续工作按 base 分支叠起来。PR 以 ready 状态开，通过本次运行的 PR 工具，设 `draft: false`。没有这个工具时，用 `gh pr create`，不加 `--draft`；如果 Origin 的 CLI 能解析这个仓库，就用 `origin pr create --status open`。开 PR 不会开始盯 PR。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/opening-a-pr.md）
<<< @/upstream/skills/poteto-mode/playbooks/opening-a-pr.md{md}
:::
