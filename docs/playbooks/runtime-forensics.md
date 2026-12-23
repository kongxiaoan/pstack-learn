---
title: 运行时取证
---

# 运行时取证 <Badge type="info" text="runtime-forensics" />

> 对正在运行的进程取证：内存泄漏、空闲时 CPU 空转、渲染闪烁。给活进程装上探针拿真实数据，交付一份带引用的诊断，不交修复。

## 导读

### 它解决什么问题

“应用开着不动，风扇一直转”这类问题，光读源码几乎找不到原因，因为问题只在特定运行时状态下出现。Agent 读源码会编出一个听上去合理的解释，然后去改，改完问题还在。这个剧本要求直接对活进程取证：CPU profile、堆快照、CDP trace，把产物压缩成“确凿证据”（smoking gun），再在活进程上注入探针，证明这个机制确实成立。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：症状正在发生，原因不明。
- 抓信号用操控 skill（`control-ui` / `control-cli`）。
- 大产物交给子代理解析，主会话只留结论，这是原则 [守住上下文窗口](/principles/guard-the-context-window)。
- 只诊断不修。原因明确后，交给 [修 bug](/playbooks/bug-fix) 或 [性能问题](/playbooks/perf-issue)。
- 如果产物已经现成（别人给了你一个 profile 文件），走姊妹剧本 [trace 取证](/playbooks/trace-forensics)。

### 运作流程

1. 在对应运行面上抓活信号：CPU 空转抓 CPU profile，泄漏抓堆快照，视觉问题抓 CDP trace。
2. 把产物压成确凿证据：热路径上的函数、从泄漏对象到 GC 根的引用链、没有输入却一直触发的循环。
3. 在活进程上注入埋点或热修，低成本地证明机制。
4. 映射回源码：文件、符号、分配或调度的那一行。
5. 吞吐检查点一行写 n/a。

### 例子

用户输入：

```text
/poteto-mode 应用放着不动，CPU 一直占 30%，帮我查一下原因，先别改。
```

Agent 的做法：

1. 用 `control-ui` 通过 CDP 连上空闲的渲染进程，录 10 秒 CPU profile。
2. 下派子代理解析 40 MB 的 profile，只回报前几位热点：`requestAnimationFrame` 回调 `tickCursorBlink` 占 78%，每帧都在触发，即使窗口失焦。
3. 通过 CDP `Runtime.evaluate` 在活进程里把 `tickCursorBlink` 包一层计数器，2 秒内触发 120 次，和 60 fps 吻合；再临时把它替换为空函数，CPU 降到 1%。机制成立。
4. 映射回源码：`src/editor/cursor.ts:88`，失焦时没有取消 `requestAnimationFrame`。

回复：抓到的信号（10 秒 CPU profile）、缩减后的结论、证明方式（计数 + 热替换）、源码位置、产物路径。最后一句：要修的话交给修 bug 剧本。

### 值得学的地方

- **先证明机制，再相信它。** 在活进程里注入一行代码就能验证假设，比改源码、重新构建、再复现便宜得多。
- **诊断和修复分开。** 这让结论是干净的，也让后续的修 bug 剧本有一个确定的起点。
- **大产物不进主会话。** 几十 MB 的 profile 进上下文会把主会话撑爆，交给子代理只取结论。

## 中文译文

### 运行时取证

**诊断归你。给活进程装探针，不要对着源码推理。** 交付物是一份带引用的诊断，不是修复。

1. 在对应的运行面上，用操控 skill 抓活信号：进程空转就抓 CPU profile，泄漏就抓堆快照（heap snapshot），视觉闪烁就抓 CDP trace。要一个真实的产物，不要猜测。
2. 把产物缩减成确凿证据：热路径上的那个函数，从泄漏对象到 GC 根的引用链（retainer chain），没有输入却一直触发的那个循环。大产物放到子代理里解析（[**guard-the-context-window**](/principles/guard-the-context-window) 原则 skill），主会话只留缩减后的结论。每个子代理的推理档位按活来定，见 Subagents 一节。
3. 相信机制之前先证明它。通过 CDP eval 往运行中的进程注入埋点，或者不重新加载就热修活代码，低成本地确认假设。
4. 把结论映射回源码：文件，符号，分配内存或安排调度的那一行。
5. 吞吐检查点只写一行：`throughput checkpoint: n/a, read-only forensics`。

**回复：** 抓到的信号，缩减后的结论，你怎么证明的机制，源码位置，产物路径。没被要求就不修。原因清楚后，交还给修 bug 或性能问题剧本。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/runtime-forensics.md）
<<< @/upstream/skills/poteto-mode/playbooks/runtime-forensics.md{md}
:::
