---
title: 构建与清理
---

# 构建改动，清理 diff <Badge type="info" text="Build the change and clean the diff" />

> 指南第 5 章：动手写代码时，提示词里该写什么，写完之后怎么把 diff 清干净再提交。

## 导读

前两章讲的是“先弄懂代码”和“先定设计”，这一章开始真正改代码。它回答两个问题：

- **怎么给构建类任务写提示词。** 修 bug、加功能、重构、性能优化各有一个剧本，它们的共同规矩是：你只管说清观察到的现象和不能变的东西，要什么证据由剧本来提。本章给了四个可以直接套用的提示词模板，还介绍了 Hillclimb（爬坡）和两个只诊断不修复的 forensics 剧本。
- **怎么让 diff 好审。** 代理写出来的代码常带着解说式注释、没必要的防御判断和死掉的兼容路径。本章讲三个清理工具的分工：`/deslop` 清代码，[`/unslop`](/skills/unslop) 清文字，[`/no-comments`](/skills/no-comments) 把注释交给一个没写过它们的评审者去删。

读完你应该会：用一句话写出带验收标准的构建提示词；知道什么时候敲 [`/tdd`](/skills/tdd)、什么时候不该硬写测试；提交之前把 diff 清理到评审者看着不累。

本章提到的剧本可以在站内对照着读：[Bug fix](/playbooks/bug-fix)、[Feature](/playbooks/feature)、[Refactoring](/playbooks/refactoring)、[Perf issue](/playbooks/perf-issue)、[Hillclimb](/playbooks/hillclimb)、[Opening a PR](/playbooks/opening-a-pr)。

## 中文译文

构建类剧本有同一套规矩：说清你观察到了什么，要什么证据交给剧本去提。本页先讲常见的构建任务各自该在提示词里写什么，再讲让 diff 保持好审的清理习惯。

### 给每个构建剧本写上你已经知道的东西 {#prompt-each-build-playbook-with-what-you-know}

修 bug 的提示词写清症状，并要求先复现：

```text
/poteto-mode this command emits two records after a retry. repro first, then fix and verify.
```

加功能的提示词写清要什么行为，以及什么不能变：

```text
/poteto-mode add a --json flag. text output stays byte-identical. verify both forms.
```

重构的提示词先把行为钉住，再动结构：

```text
/poteto-mode move parsing into one module, zero behavior change. record the current output first and prove it's unchanged after.
```

性能问题的提示词写测量结果，不写感觉：

```text
/poteto-mode startup takes 1.8s on this fixture. trace it, fix the measured cause, show me before and after.
```

这几条会各自路由到对应的剧本（[Bug fix](/playbooks/bug-fix)、[Feature](/playbooks/feature)、[Refactoring](/playbooks/refactoring)、[Perf issue](/playbooks/perf-issue)），剧本会补上你没写的步骤：先复现再修，先说清数据形状再实现，先钉住行为再改结构，先 profile 再优化。

如果要持续改进某一个数字，用 [Hillclimb 剧本](/playbooks/hillclimb)。给它指标、目标值，以及最少尝试次数（a floor on attempts），它会一次只试一个假设，循环往复，测量环境（measurement harness）冻结不动。有效的改动留下，其余全部回滚。

两个性能剧本都会用 [`/benchmark-checklist`](/skills/benchmark-checklist) 审核自己的数字。Perf issue 审核基线以及之后的每一个数字，Hillclimb 在冻结测量环境之前先审核它。什么时候该自己敲这个命令，见[验证与上线](/guide/06-verify-and-ship#vet-a-measured-number-with-benchmark-checklist)。

有时候你想先知道原因，暂时不修。如果症状正在发生，比如内存泄漏、空闲时 CPU 空转、画面错乱，[Runtime forensics 剧本](/playbooks/runtime-forensics)会给运行中的进程加观测。如果你手里已经有抓好的 profile，[Trace forensics 剧本](/playbooks/trace-forensics)会读这个产物，把最热的栈帧对应到源码。两者给出的都是诊断，不是修复：

```text
/poteto-mode here's a cpuprofile from the slow startup. tell me where the time goes and which source lines own it. no fix yet.
```

### 用 `/tdd` 先写失败的测试 {#write-the-failing-test-first-with-tdd}

如果一个 bug 有便宜的本地测试路径，整条提示词可以只有两个词：

```text
/tdd implement
```

有上下文在，这就够了。[`/tdd`](/skills/tdd) 先写一个最小的测试，让它因为预期的原因失败，然后写修复，再重跑测试。如果写测试需要大面积搭测试环境，或者要写脆弱的 mock，skill 会直说，改用最接近的可执行检查。真实命令是更强的证据时，别硬塞测试。

### 按名字加载 TypeScript 规则 {#load-the-typescript-rules-by-name}

[`typescript-best-practices`](/skills/typescript-best-practices) 把类型系统相关的原则落成具体规则：可辨识联合（discriminated union）、边界处用 `unknown`、穷举所有变体、从 schema 推导类型。它不会自动加载，所以任务涉及 `.ts` 或 `.tsx` 文件时，敲 `/typescript-best-practices`。

### 提交之前先清理 {#clean-before-you-commit}

[Opening a PR 剧本](/playbooks/opening-a-pr)每次提交前都会对 diff 跑 `/deslop`，poteto-mode 会对 PR 描述和提交说明（commit body）用 [`/unslop`](/skills/unslop)。`/deslop` 属于 `cursor-team-kit` 插件，不在 pstack 里。没装的话，直接用大白话要同样的结果：删掉解说式注释、没有依据的防御判断、已经死掉的兼容路径，以及无关的改动。

处理文字时，`/unslop` 接收一个目标，外加你自己的额外规则：

```text
/unslop the readme changes, no emdashes
```

你会慢慢形成自己的简写。像 `unslop that, tighten it` 这么短的提示词，skill 也能读懂意图。

### 用 `/no-comments` 清掉注释 {#strip-the-comments-with-no-comments}

注释要单独过一遍，而且不能由写它的那个代理来过。作者会护着自己的注释，就像你会护着你的。所以在评审之前，把注释交给一双新眼睛：

```text
/no-comments the diff
```

[`/no-comments`](/skills/no-comments) 会启动 [Comment Sicko](/agents/comment-sicko)。这是一个只读的评审者，保留清单很短：许可证头、公开 API 上的文档注释、解释代码说不清的事情的链接、被外部依赖逼出来而你又改不了的行为。其他的一律删掉。你自己代码里让人意外的地方，不在豁免之列。这类注释会以重构标记（refactor flag）的形式返回，`/no-comments` 会从根因上修掉它认可的那些标记。如果一条注释声称有某个约束，比如 "do not remove"，skill 会提议把这个说法编码成类型、测试或 lint。不管走哪条路，注释最后都会删掉。

这里的分工值得记清楚。`/deslop` 清理代码里的糙活，`/unslop` 清理文字里的糙活，`/no-comments` 把注释交给一个没写过它们的评审者。

**踩坑提醒：** 清理不是可做可不做的打磨。一个满是解说式注释和防御性冗余的 diff，在评审者眼里就是没做完，而且多出来的代码正是下一个 bug 藏身的地方。如果 diff 读起来有水分，提交之前说一句 `deslop it`，别等评审指出来再说。

下一章：[验证与上线](/guide/06-verify-and-ship)。

## 英文原文

::: details 展开英文原文（docs/guide/05-build-and-clean.md）
<<< @/upstream/docs/guide/05-build-and-clean.md{md}
:::
