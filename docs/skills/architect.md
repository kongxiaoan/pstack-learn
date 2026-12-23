---
title: 先画结构再写代码
---

# 先画结构再写代码 <Badge type="info" text="architect" />

> 写代码之前，先把改动涉及的系统摸一遍，画出两种不同的结构（类型、函数签名、模块边界），选更好的那个。设计大或有争议时，改跑 arena。

## 导读

### 它解决什么问题

Agent 拿到任务就开写，写出来的结构往往是“第一个能跑通的形状”。状态散在好几处，同一件事有两三种做法，调用方得知道一堆内部细节。等功能堆上去，再想改结构就得动很多地方，于是开始打补丁，补丁上再打补丁。

architect 要求在写第一行实现之前，先做三件事：把改动碰到的每个系统摸清楚；画两个**不同**的结构草图；按三条标准选一个。三条标准很具体：

- 每份状态只有一个主人（one owner）。
- 每件事只有一种做法。
- 调用方需要知道的东西最少。

开工以后，如果同一类变通写法反复出现，说明结构本身错了，要重新设计，不要继续打补丁。

### 在 pstack 里的位置

architect 是 pstack 里被调用得最多的设计入口：

- [poteto-mode](/entry/poteto-mode)：“Code → name the data shape first. Across a function boundary → **architect**.” 写代码先说清数据形状；改动跨越函数边界，就走 architect。
- [Feature 剧本](/playbooks/feature) 第 2 步：用 architect 定形状。
- [Bug fix 剧本](/playbooks/bug-fix)、[Perf issue 剧本](/playbooks/perf-issue)：修复跨函数边界时，先 architect。
- [Refactoring 剧本](/playbooks/refactoring)：目标形状跨函数边界时，先 architect 再动手搬。
- [Prototype 剧本](/playbooks/prototype)：原型选定方向后，交给 Feature 或 architect 做正式构建。
- [figure-it-out](/skills/figure-it-out)：单向门的设计决策跑 architect。
- [no-comments](/skills/no-comments)：某处修复需要定形状时，跑一次 `/architect`，停在草图阶段。

architect 往下只调用一个东西：设计大或有争议时，跑 [arena](/skills/arena)，让多个模型各画一版再择优合成。设计定下来以后如果仍有争议、而且改起来很贵，官方指南建议再跑一次 [interrogate](/skills/interrogate)。

### 运作流程

1. 追踪改动涉及的每个系统：调用方、被调用方、数据流向、谁持有哪份状态。
2. 画两个不同的结构。每个都写到类型、签名、模块边界这一层。
3. 用上面三条标准比较，选一个。
4. 规模大或有争议的，第 2、3 步换成 arena。
5. 实现过程中盯着：同样的变通写法第二次出现，就回到第 2 步重新设计。

### 一个例子

操作者要给一个 CLI 工具加“导入外部配置”的功能，配置可能来自本地文件、HTTP、环境变量。输入：

```text
/architect 设计导入流程，先别写代码。我最关心调用方怎么用。
```

Agent 先读了现有的配置加载代码，发现当前有两处各自解析 YAML，缓存放在一个全局变量里。然后给出两个草图：

```text
方案 A：每种来源一个 Loader 类，各自负责解析、校验、缓存
  interface Loader { load(): Promise<Config> }
  问题：校验逻辑写三遍，缓存有三个主人

方案 B：来源只负责取字节，解析和校验集中在一处
  type Source = { kind: 'file' | 'http' | 'env'; read(): Promise<string> }
  function importConfig(source: Source): Promise<Config>
  缓存只在 importConfig 里，调用方只需要构造一个 Source
```

选 B：状态（缓存）只有一个主人；解析只有一种做法；调用方只需要知道 `Source` 和 `importConfig` 两样东西。同时指出，现有那两处重复解析 YAML 的代码，应该先迁移到 `importConfig` 再删掉。

### 值得学的地方

1. **强制画两个。** 只画一个，等于没有比较。第二个方案哪怕最后被否，也会逼着你说清楚第一个好在哪。
2. **选型标准可以检查。** “一个主人、一种做法、调用方知道得最少”都能对着草图逐条核对，比“更优雅”“更清晰”这种说法有用得多。
3. **把“反复打补丁”当成重新设计的触发器。** 这给了 Agent 一个明确信号，什么时候该停下来回头看结构，而不是一路补到底。

## 中文译文

**Frontmatter**

| 键 | 值 |
|---|---|
| `name` | `architect` |
| `description` | 在写代码之前先画出类型、签名和模块结构，然后在实现逐步填进来的过程中一直盯着。用于 `/architect`、“architect this”、“design this”，或者一上来就写代码会把形状定错的、不简单的工作。 |
| `disable-model-invocation` | `true`（模型不会自动加载这个 skill，只能由斜杠命令或其他 skill 显式调用） |

# Architect

写代码之前，先追踪这个改动碰到的每个系统，然后为它画两个不同的结构（类型、签名、模块边界），选其中这样的一个：每份状态只有一个主人，每件事只有一种做法，调用方需要知道的东西最少。如果变通写法反复出现，就重新设计，不要打补丁。

设计规模大或有争议时，跑 **arena** skill，不要自己一个人画草图。

## 英文原文

::: details 展开英文原文（skills/architect/SKILL.md）
<<< @/upstream/skills/architect/SKILL.md{md}
:::
