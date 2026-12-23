---
title: 能带走什么
---

# 能带走什么

> 不装 pstack，也能把它的做法用到自己的 Agent 配置里。下面按投入从小到大排列。

## 马上能用的

### 1. 给 Agent 定一个“证据门槛”

在你的 `CLAUDE.md` 或 `AGENTS.md` 里加一句：

```md
声称修好了 bug，必须贴出修复前失败、修复后通过的原始输出。
“编译通过”“单元测试通过”不算验证。
```

这一句就能挡掉 Agent 最常见的“看起来修好了”。来源：[prove-it-works](/principles/prove-it-works)、[bug-fix 剧本](/playbooks/bug-fix)。

### 2. 评审意见必须带复现

让 Agent 做代码评审时，要求每条意见附上实际跑过的命令和输出，没跑过的风格、命名、“以后可能有风险”一律不报。评审意见会少很多，但留下来的都是真问题。来源：[interrogate](/skills/interrogate)。

### 3. 规则写清楚“什么时候用”

写 skill 或规则的 description 时，用“遇到什么情况时用”开头，不要写“这是一个用于……的工具”。Agent 靠描述决定要不要加载，触发条件比功能介绍有用得多。来源：全部 [原则](/principles/) 的写法。

### 4. 允许 Agent 说“不”

加一句：“被问要不要做某事时，给出真实判断，不值得做就直接说不值得。”来源：[poteto-mode](/entry/poteto-mode) 的 Autonomy 一节。

## 花一点时间的

### 5. 把纠正变成结构

每当你第二次纠正 Agent 同一个错误，就别再往提示词里加话了，按这个顺序找办法：

1. 能不能改架构，让错误根本写不出来？
2. 能不能用类型挡住？
3. 能不能加一个 lint，报错信息里直接写该怎么改？
4. 能不能加一个测试？
5. 以上都不行，才写进文档。

还有一条：新加的检查要拿一个真实的历史错误跑一遍，确认它真的会报错。来源：[correct](/skills/correct)、[encode-lessons-in-structure](/principles/encode-lessons-in-structure)。

### 6. 子代理守则

如果你的工作流会派子代理，写一份 `worker.md` 这样的守则，在每个子代理的任务说明第一行写“先读 `<绝对路径>`”。守则里至少写上：

- 任务说明里的验收标准就是全部标准，不准自己加；
- 能撤回的事自己选，选完说明理由；
- 哪几类事必须停下来。

来源：[worker.md](/agents/worker)、[poteto-agent](/agents/poteto-agent)。

### 7. 编排放在最外层

需要派子代理的流程（跑剧本、多模型比稿、并行铺开）必须由最外层会话执行，因为子代理不能再派子代理。这条在 Claude Code 里同样成立。来源：[poteto-agent](/agents/poteto-agent) 的演变史。

## 值得系统借鉴的

### 8. 剧本 + todo 列表

把团队里常见的几类活（修 bug、做功能、发版）各写成一份步骤清单，要求 Agent 开工前先原样抄进 todo 列表。比写一大段“请注意……”管用得多。来源：[剧本总览](/playbooks/)。

### 9. 分层按需加载

入口文件只写触发规则和索引，正文放在叶子文件里，用到才读。入口越短，Agent 越能把上下文留给代码。来源：[架构设计](/structure/architecture)。

### 10. 改提示词也做对照实验

改了 skill 或规则以后，用同一个任务分别跑改前和改后，记录 Agent 的实际行为（读了哪些文件、调了几次工具）。pstack 的 PR 里经常能看到这种表格。来源：[eval 剧本](/playbooks/eval)、[poteto-agent](/agents/poteto-agent) 里引用的 PR #597。

## 不建议照搬的

- **外部动作默认不问人。** pstack 允许 Agent 不经确认就在团队聊天里发消息、更新工单。如果你的团队有沟通规范，这一条要收紧。
- **自动合并类剧本。** [shipping](/playbooks/shipping)、[autopilot-full](/playbooks/autopilot-full) 会一路合到主分支。如果你的仓库有合并规范（比如要用指定的合并说明、一次只合一个），直接用会冲突。
- **默认最高档模型和多模型评审组。** 效果好，但成本高。建议只在有争议的设计、风险高的改动上用 [arena](/skills/arena) 和 [interrogate](/skills/interrogate)。
- **依赖 Cursor 独有功能的步骤。** Bugbot、Cursor Automations、`cursor-team-kit` 里的 `/deslop`、`control-ui` 在其他宿主里都用不了。

## 读完以后

如果只记住一句话，可以是这句：**Agent 的问题大多不是能力不够，而是没有被要求拿出证据。** pstack 的几十个文件，大部分都在从不同角度要证据。
