---
title: 接手会话
---

# 接手会话 <Badge type="info" text="session-pickup" />

> 接手之前某个 Agent 没做完的工作：读它留下的记录，找到续做点，不要重做。

## 导读

### 它解决什么问题

新开一个会话接着干昨天的活，Agent 的本能是“我先从头验证一遍”：重新复现 bug、重新调查已经有结论的问题、重新跑已经过了的测试。这既浪费时间，也可能因为环境变化得出不同结论，把之前的决定推翻。另一个极端是完全相信上一个 Agent 的自述，结果它说“已经修好”的东西其实没修好。

这个剧本在两者之间取了一个清楚的位置：上一份记录是权威输入，不要重新推导；但在真实产物上，要对照原始目标核实继承来的结论，因为“上一个 Agent 说通过了”不是证据。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：用户说“接着昨天那个干”“把这个云端代理的活接过来”。
- 和 [安全暂停](/playbooks/pause-safely) 是一对：那个留下续做笔记，这个读它。
- 解析长 transcript 交给子代理，遵循 [守住上下文窗口](/principles/guard-the-context-window)；核实结论遵循 [证明它能用](/principles/prove-it-works)。
- 第 4 步把剩下的工作路由到对应剧本，之后就由那个剧本负责。
- 读历史对话也可以用 [`recall`](/skills/recall)。

### 运作流程

1. 找到之前的记录：本地 transcript、云端代理 URL 或推送过的分支。先读元数据和最后几条消息，再往回找决策点。
2. 重建运行状态：分支和 worktree、已落地的内容、未完成的 todo、已做的决定。
3. 对比完成和待办，说出续做点，不重做。
4. 路由到对应剧本，选定结论：继续执行、交付已完成的建议、确认或推翻之前的结论、或者复盘一次失败的运行。
5. 在真实产物上对照原始目标核实继承来的结论。

### 例子

用户输入：

```text
/poteto-mode 昨晚那个修 Safari 布局的会话断了，接着做完。
```

Agent 的做法：

1. 在当前工作区的 `agent-transcripts/` 下找到昨晚的 transcript，3000 多条消息。派一个子代理解析，只返回时间线：复现成功（Safari 17 上 flex gap 不生效），根因确认，修复写了一半，最后一条消息是“改到 `LoginForm.css` 第 40 行，准备加 fallback”。另外找到 `/tmp/safari-login-resume.md` 续做笔记。
2. 重建状态：分支 `fix/safari-login-layout`，worktree 在 `../app-worktrees/safari-login`；`git log` 显示已有一个“失败的复现测试”提交和一个 `wip:` 提交；todo 里剩“完成 fallback、验证、开 PR”。
3. 续做点：完成 `LoginForm.css` 的 fallback。不重新复现，不重新找根因。
4. 剩下的工作属于 [修 bug](/playbooks/bug-fix) 剧本，从它的第 3 步继续。
5. 修完后，用 `control-ui` 在 Safari 17 上打开登录页，对照原始目标（布局不错位）核实；顺带确认之前那个复现测试现在通过。

回复：上一个 Agent 停在哪（fallback 写到一半），继承了什么、重做了什么（什么都没重做），续做点，结果（修复完成，已开 PR）。

### 值得学的地方

- **“从头验证”是一种偏见。** 剧本直接点名：想“从零开始验证一遍”，说明你把权威记录当成了不可信的东西。
- **信记录，但不信自述。** 决定和进度沿用，结论要在真实产物上核实。这两条看起来矛盾，实际分工很清楚。
- **不跨工作区读 transcript。** 隐私边界写成了规则，不靠 Agent 自觉。

## 中文译文

### 接手会话

**续做点归你。读之前的记录，不要重做。**

1. 找到之前的记录。可能是当前工作区 `agent-transcripts/` 目录下的本地 transcript（系统提示里给出了路径。不要跨 `~/.cursor/projects/*/` 做 glob，那会越过工作区边界，读到无关项目里的私人对话），一个云端代理的 URL，或者一个推送过的分支。先读元数据概览和最后几条消息，再往回扫，找决策点。长 transcript 放到子代理里解析，主会话只留缩减后的时间线（[**principle-guard-the-context-window**](/principles/guard-the-context-window) skill）。每个子代理的推理档位按活来定，见 Subagents 一节。
2. 重建运行状态。分支和 worktree，已经落地了什么（`git log`，对 base 做 `git diff`），未完成的 todo，已经做出的决定。之前的记录是权威输入。克制住重新推导一遍的倾向。
3. 对比已完成和待完成。把已上线的和计划的对比，说出续做点，不要重跑之前的复现，也不要重做已完成的工作。“让我从头验证一遍”，意味着你把一份权威的记录当成了不可信的东西。
4. 把剩下的工作路由到对应的剧本，并选定结论：继续执行，交付一个已完成的建议，确认或推翻之前的结论，或者对一次失败的运行做复盘。接手剧本到这里结束。之后由被路由到的剧本负责。
5. 在真实产物上，对照原始目标核实继承来的结论（[**principle-prove-it-works**](/principles/prove-it-works) skill）。之前的自述说通过了，不算证明。

**回复：** 上一个 Agent 停在哪里，你继承了什么、重做了什么（最好什么都没重做），续做点，以及结果。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/session-pickup.md）
<<< @/upstream/skills/poteto-mode/playbooks/session-pickup.md{md}
:::
