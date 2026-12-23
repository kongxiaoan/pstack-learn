---
title: 让错误不再发生
---

# 让错误不再发生 <Badge type="info" text="correct" />

> 找出 Agent 在这个仓库里反复犯的错，把每一类改成“犯不了”。优先级依次是架构、类型、报错信息点名修法的 lint、测试，文档放最后。每次操作者纠正 Agent，都再做一遍。

## 导读

### 它解决什么问题

你在聊天里第三次告诉 Agent“别直接调数据库客户端，走 repository 层”。这次它听了，下一个会话又忘了。往 `AGENTS.md` 里加一句也没用：Agent 只看它打开的文件，照抄离它最近的例子，选能编译通过的最短路径。规则写在文档里，它跳过时什么都不会失败。

这个 skill 的思路是：不要再教 Agent，改仓库，让错误的写法编译不过、lint 不过、测试不过。

### 在 pstack 里的位置

- 操作者用 `/correct` 手动调用，可以带一句描述，也可以不带参数，让它自己从历史里找。
- 和 [`reflect`](/skills/reflect) 分工：`/reflect` 根据一次会话改 skill；`/correct` 改仓库，让一类错误不再回来。
- 和 [`no-prose`](/skills/no-prose) 分工：`/correct` 从反复出现的错误出发加检查；`/no-prose` 从已有文档出发删文字。
- 修复需要新边界时，和 [`architect`](/skills/architect) 搭配。
- 体现的原则是 [把教训写进结构](/principles/encode-lessons-in-structure)。

### 运作流程

1. **找错误类别。** 读最近的 commit、revert、review 评论、Agent 说明文件，以及解释绕路写法的注释。把错误归类，同一类出现两次才算数。
2. **在能起作用的最高层修。** 架构 > 类型 > lint 或 CI 检查 > 测试 > 文档。
3. **修复并证明。** 最常见的几类现在就修，每类一个 commit。证明每个新检查在一次真实的历史错误上会失败。本地和 CI 跑同一条命令。
4. **维护规则表。** 在 Agent 说明文件里放一张表，每条规则对应执行它的东西。被纠正时加规则；已有规则却没东西执行，算一次重犯，就在同一个改动里往高层修。
5. **回复**：每一类的证据、选了哪一层、为什么更高的层不行。

### 一个例子

```text
/correct agents keep adding new config flags without registering them in the schema
```

Agent 翻 git 历史，找到 4 次 revert 和 6 条 review 评论都在说同一件事：新加的配置项直接 `process.env.FOO` 读取，没在 `configSchema` 里注册，结果默认值和文档都缺。

- 架构层：把 `process.env` 的读取收进 `config/index.ts`，其他文件只能 `import { config }`。原本 37 处直接读取，一次迁完。
- 类型层：`config` 的类型从 zod schema 推导，没注册的键在类型上不存在。
- lint 层：加一条 `no-restricted-properties`，禁止在 `config/` 之外访问 `process.env`，报错信息写“在 `config/schema.ts` 注册后通过 `config.xxx` 读取”。
- 证明：checkout 一次历史上出错的 commit，跑 `pnpm lint`，确实报错。

回复里写：这类错误在架构层就消除了；类型和 lint 作为兜底；没写文档，因为已经没有需要判断的部分。

### 值得学的地方

- **假设每个贡献者都是“只看到打开的文件、照抄最近的例子、走最短路径”的 Agent。** 这个假设很悲观，但很实用：让一个从单个文件看起来对的改动，对整个仓库也对。
- **lint 报错要点名修法。** 不是“禁止访问 process.env”，而是“改用 `config.xxx`”。Agent 看到报错就知道怎么改，不需要去读文档。
- **规则表配执行者。** 每条规则旁边写着是谁在执行它。一条规则没有执行者，它就会在下一次被纠正时暴露出来。错误不可能再发生时，规则就删掉。

## 中文译文

### frontmatter

| 键 | 原文 | 译文 |
|---|---|---|
| `name` | `correct` | `correct` |
| `description` | Find the mistakes agents keep repeating in this repo and make each one impossible. Try architecture first, then types, then a lint whose error names the fix, then a test, and write docs last. Prove each check fails on a real past mistake. Repeat this each time the operator corrects you. Use for /correct. | 找出 Agent 在这个仓库里反复犯的错，让每一个都不可能再发生。先试架构，再试类型，再试报错信息点名修法的 lint，再试测试，文档放最后。证明每个检查在一次真实的历史错误上会失败。每次操作者纠正你，都重复这件事。用于 `/correct`。 |
| `disable-model-invocation` | `true` | 模型不会自己加载它，只能被点名调用。 |

### Correct

操作者在这个仓库里一直为同样的错误纠正 Agent。改仓库，让下一个 Agent 犯不了这些错。

假设每个贡献者都是一个 Agent：它只看到自己打开的文件，照抄最近的例子，选能编译通过的最短路径。把仓库设计成这样：一个从单个文件看起来对的改动，对整个仓库也是对的。

#### 找出错误类别

先读最近的 commit、revert、review 评论、Agent 说明文件，以及解释绕路写法的注释。把错误分组成类别。一个类别出现过两次才算数。

#### 在能起作用的最高层修每一类

1. **用架构消除它。** 每一份状态只有一个所有者，每个任务只有一种受支持的做法。把内部实现藏起来，让错误的 import 直接失败。用单一事实来源替换需要手动同步的列表。删掉 Agent 会照抄的旧做法和死代码。
2. **用类型强制它，让坏状态写不出来。** 如果坏代码还能编译，加一条 lint 或 CI 检查，报错信息点名应该改用的文件、类型或函数。如果这种写法已经很普遍，只在改动新增它时才失败。
3. **测试行为。** 如果一个测试在它检查的行为坏掉时仍然通过，或者在只有内部实现变化时失败，修好它或删掉它。
4. **文档或 Agent 规则放最后写，只用于需要判断的事。** Agent 跳过它们时，什么都不会失败。

#### 修复并证明

然后现在就修最常见的几类，每类一个 commit。证明每个新检查在一次真实的历史错误上会失败。本地和 CI 跑同一条命令。例外写在出问题的那一行上，附上理由、过期日期和一位人类的批准。

#### 维护规则表

最后，在 Agent 说明文件里维护一张表，每条规则配上执行它的东西。操作者纠正你时，修掉错误并加上规则。如果规则已经在表里、却没有东西执行它，那就是一次重犯，在同一个改动里把它修到能起作用的最高层。一条规则对应的错误不可能再发生时，删掉这条规则。

**回复：** 每一类错误及其证据，你选了哪一层，以及为什么更高的层不行。

## 英文原文

::: details 展开英文原文（skills/correct/SKILL.md）
<<< @/upstream/skills/correct/SKILL.md{md}
:::
