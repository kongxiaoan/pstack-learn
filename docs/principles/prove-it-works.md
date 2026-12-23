---
title: 证明它能用
---

# 证明它能用 <Badge type="info" text="principle-prove-it-works" />

> 完成任务之后、宣布完成之前，对着真实的产物验证：跑功能、读实际的值、看 diff。“能编译”、自我汇报、缓存的输出都不算。

## 导读

### 它解决什么问题

“已完成，测试全部通过。”这句话可能意味着很多事：测试确实覆盖了改动；测试根本没跑到改动的代码；Agent 跑的是上一次的缓存结果；Agent 根本没跑，只是“认为”会通过。从这句话本身，你分不出是哪一种。

这条原则要求 Agent 拿出看得见的证据：真实的命令输出、真实写入的数据、真实的界面截图。它也是整个 pstack 最核心的一条：[指南](/guide/) 反复强调“给 Agent 一个检查办法”，能检查自己工作的 Agent 会一直干到检查通过。

### 在 pstack 里的位置

它属于 Verification 组，是被引用最广的原则。[Refactoring 剧本](/playbooks/refactoring) 要求在真实产物上证明行为没变，不能只是“能编译”；[Hillclimb 剧本](/playbooks/hillclimb) 禁止从读代码推断出收益；[Session pickup 剧本](/playbooks/session-pickup) 要求重新验证从上一个会话继承来的结论，“之前的自我汇报通过了”不算证明；[`arena`](/skills/arena) 合成的结果也要按这条验证。[`/poteto-help`](/skills/poteto-help) 给用户的建议是：回复里拿绿色的构建当成功证据时，就说“apply prove it works”。

### 怎么用

1. 找到“真东西”：用户真正会看到或用到的那个输出。
2. 直接检查它：跑一遍功能，读出数据库里的值，打开 diff 看。
3. 检查失败时，先怀疑检查方法（是不是看错了文件、连错了环境），再怀疑系统。
4. 能写成脚本就写成脚本，输出放在人看得见的地方。需要事后审计时，提交这个脚本。

### 对照：违反 vs 遵守

场景：给 CLI 加 `--json` 参数，要求原来的文本输出逐字节不变（就是 [安装 pstack](/guide/01-setup) 一页里的第一个任务）。

违反：

```text
Agent：已添加 --json 参数。tsc 编译通过，现有单元测试全部通过。完成。
```

编译通过只说明类型对，单元测试可能根本没覆盖输出格式。

遵守：

```bash
# 文本输出逐字节不变：用改动前的构建产物做基线
git stash && pnpm build && ./bin/report --since 2026-12-01 > /tmp/before.txt && git stash pop
pnpm build && ./bin/report --since 2026-12-01 > /tmp/after.txt
cmp /tmp/before.txt /tmp/after.txt && echo "text output identical"

# JSON 输出是合法 JSON，且条目数和文本输出一致
./bin/report --since 2026-12-01 --json | jq 'length'
grep -c '^- ' /tmp/after.txt
```

回复里贴上这几条命令的真实输出：`text output identical`、`37`、`37`。

### 一个场景

用户输入：

```text
/poteto-mode 修一下注册邮件里的链接，现在点进去是 404。
```

Agent 的做法：改完链接模板后，它没有只说“模板已修复”。它在本地触发一次注册，从测试邮箱服务里取出真实发出的邮件，提取链接，用 `curl -I` 请求，贴出 `HTTP/1.1 200 OK`。回复里点名“证明它能用”，说明它改变的决定：验证对象从“模板文件里的字符串”换成了“真实发出的邮件里的链接”。

### 值得学的地方

- 原文直接列出了常见的代理指标：文件修改时间、自我汇报、缓存输出、“能编译”。这份清单本身就很有用。
- “检查失败时，先怀疑观察方法”是一条反直觉的好建议。很多“诡异 bug”其实是看错了日志、连错了环境。
- 关于证据保留的分寸：输出要让人看到，但只有需要事后审计时才提交进仓库。不是每个验证脚本都要留下来。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-prove-it-works` |
| `description` | 完成一项任务之后、宣布完成之前用这条。对着真实的产物验证（跑一下功能，读出实际的值，看 diff），而不是看代理指标、自我汇报或者“能编译”。 |
| `disable-model-invocation` | `true` |

### 证明它能用

每个产出都要通过直接检查真东西来验证：跑功能，读实际的值，看 diff。代理指标（文件修改时间、自我汇报、缓存的输出、“能编译”）不算数。检查失败时，先怀疑观察方法，再怀疑系统。

能写成脚本时就写成脚本。一个能重跑这次对比的确定性脚本，胜过看一眼。把它的输出放在人看得到的地方；只有当这条记录以后必须能审计时，才提交它。

## 英文原文

::: details 展开英文原文（skills/principle-prove-it-works/SKILL.md）
<<< @/upstream/skills/principle-prove-it-works/SKILL.md{md}
:::
