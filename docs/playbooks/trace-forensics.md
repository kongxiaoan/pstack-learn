---
title: trace 取证
---

# trace 取证 <Badge type="info" text="trace-forensics" />

> 手里已经有一份性能产物（cpuprofile、trace、spindump、堆快照），从这份现成数据里读出原因。不重跑，不修。

## 导读

### 它解决什么问题

用户或同事丢过来一个 `trace.json.gz`，说“帮我看看为什么卡”。Agent 常见的反应有两种：一是想办法重新跑一遍复现，绕开了手里的证据；二是直接把几十 MB 的文件塞进上下文里“读”，结果读不完，或者只看到开头一截就下结论。

这个剧本的做法是：把产物当成固定数据集，先转成可查询的形状（导进 sqlite，一行一个样本或节点），再用查询找热点，最后映射回源码。没有配对的前后产物时，结论只能叫“产物能支持的最强假设”，不能叫确认的原因。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：用户给了一份已经抓好的产物。
- 和 [运行时取证](/playbooks/runtime-forensics) 是一对：那个对活进程装探针，这个只读现成产物。
- 解析放到子代理，遵循原则 [守住上下文窗口](/principles/guard-the-context-window)。
- 只诊断，原因明确后交给 [修 bug](/playbooks/bug-fix) 或 [性能问题](/playbooks/perf-issue)。

### 运作流程

1. 识别格式，用合适的工具加载；大文件交给子代理。
2. 转成可查询的形状，比如 sqlite，一行一个样本、帧或节点。
3. 收窄到原因：查耗时最多的帧，沿调用树走到热路径；泄漏就追引用链；spindump 就找卡住的线程和等待原因。
4. 用产物自带的符号映射到源码。没有符号映射的帧不算诊断。
5. 有配对的前后产物就 diff 确认；没有就标为“最强假设”。
6. 交还诊断，吞吐检查点一行 n/a。

### 例子

用户输入：

```text
/poteto-mode 附件是用户发来的 spindump，说 Mac 版切换项目时卡了 8 秒。看看卡在哪。
```

Agent 的做法：

1. 识别为 macOS spindump 文本格式，下派子代理解析。
2. 子代理把每个线程的每个栈帧转成 sqlite 表 `frames(thread, depth, symbol, samples)`。
3. 查询：主线程 8 秒里 7.4 秒在同一个栈上，最深处是 `pthread_mutex_lock`，上层是 `ProjectIndex::flush`；另一个后台线程同时持有这把锁，在做同步磁盘写。
4. spindump 带了符号，映射到 `ProjectIndex.cpp` 的 `flush()`，主线程在切换项目时同步等待后台写完索引。
5. 只有一份产物，没有对照，所以回复里写明：这是产物能支持的最强假设，不是确认的原因。
6. 回复格式、产物路径、结论、源码位置、“未经配对产物确认”，建议交给性能问题剧本，并在修复前后各抓一次 spindump。

### 值得学的地方

- **“先变成可查询的形状，再读。”** 把 trace 导进 sqlite 是一个很朴素但有效的习惯，查询比翻文件可靠得多。
- **诚实地分级结论。** 没有前后对照，就明确说是假设。这一条防止 Agent 把单份产物里的相关性当成因果。
- **没有符号映射的帧不算诊断。** 一串十六进制地址不是结论，要么解析符号，要么直说产物里没有符号。

## 中文译文

### trace 取证

**根据产物做诊断，这件事归你。**

它和 [**运行时取证**](/playbooks/runtime-forensics) 不同，那个是给活进程装探针。这里的抓取已经存在。产物是一份固定数据集，读它，不要重新跑。工具保持通用：cpuprofile 和 `.json.gz` 用 DevTools 或 trace 解析器，spindump 用文本编辑器，heapsnapshot 用你的堆分析工具。

1. 识别格式，用合适的工具加载。大产物放到子代理里解析（[**principle-guard-the-context-window**](/principles/guard-the-context-window) skill），主会话只留缩减后的结论。每个子代理的推理档位按活来定，见 Subagents 一节。
2. 把原始产物转成可以查询的形式。把 trace 或堆快照导进 sqlite，一行一个样本、帧或节点。先拿到可查询的形状，再去读。
3. 收窄到原因。查询占用时间最多的帧，沿调用树走到热路径。如果是泄漏，就顺着引用链从泄漏对象走到 GC 根。如果是 spindump，就找那个卡在 CPU 上或者被阻塞的线程，以及它的等待原因。
4. 归因到源码。通过产物自带的符号，把热点帧映射到文件、符号和行。没有源码映射的帧还算不上诊断。要么解析出符号，要么直说产物里没有带符号。
5. 如果你有配对的抓取，就 diff 修复前后的产物来确认。否则，把结论标为产物能支持的最强假设，而不是已确认的原因。
6. 交还一份带引用的诊断，没被要求就不修。原因清楚后，路由到修 bug 或性能问题剧本。吞吐检查点只写一行：`throughput checkpoint: n/a, read-only forensics`。

**回复：** 产物和格式，缩减后的结论，源码位置，产物路径，以及有没有配对的抓取确认了结论。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/trace-forensics.md）
<<< @/upstream/skills/poteto-mode/playbooks/trace-forensics.md{md}
:::
