---
title: 编写 skill
---

# 编写 skill <Badge type="info" text="authoring-a-skill" />

> 新写或修改一个 SKILL.md。你对 skill 的文字负责：能删就删，只留会改变决策的话。

## 导读

### 它解决什么问题

Agent 写出来的 skill 通常太长：每条规则配一段理由，把别的 skill 的内容抄一遍，语气比内容还隆重。skill 会被反复加载进上下文，每多一句废话，每次运行都要付一次代价，还会稀释真正重要的规则。

这个剧本很短，但写作原则很硬：拿不准就删；只说“做什么”，不说“为什么”，除非没有理由规则会让人困惑；需要别的 skill 时按路径指过去，不要复述；能用结构（类型、README、配置）表达的，就别用文字。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：用户要写或改 skill。
- 第 1 步用 Cursor 内置的 `create-skill`（不是 pstack 的 skill）。
- 引用原则 [把教训写进结构](/principles/encode-lessons-in-structure)。
- 如果要验证 skill 改动对 Agent 行为的影响，接着走 [评测](/playbooks/eval) 剧本。
- 最后跑 [开 PR](/playbooks/opening-a-pr)。

### 运作流程

1. 用 `create-skill` 起草。
2. 校验：frontmatter 有 `name` 和 `description`，引用的文件存在，跨 skill 链接能解析。
3. 结构性的改动写测试用例；主观的跳过。
4. 开 PR。

### 例子

用户输入：

```text
/poteto-mode 写一个 skill，叫 changelog，每次发版前根据合入的 PR 生成中文更新日志。
```

Agent 的做法：

1. 用 `create-skill` 起草 `skills/changelog/SKILL.md`。初稿 90 行，有一段“为什么更新日志很重要”，还复述了 `technical-writing` 里的写作规范。
2. 按剧本删：删掉“为什么重要”整段；写作规范改成一行“文字按 `../technical-writing/SKILL.md` 写”；“按 PR 类型分组”这条规则原本配了三句解释，规则本身已经清楚，删掉解释。剩 28 行。PR 类型列表原来写在文字里，改成直接读仓库的 `.github/labels.yml`。
3. 校验 frontmatter、两个引用路径都存在。这个 skill 有固定的输入输出结构，补了一个测试用例：给定三个 PR 的元数据，输出的分组和顺序固定。
4. 开 PR。

回复：skill 的摘要，关键设计决定（为什么从 labels.yml 读分类而不是写死），校验记录。

### 值得学的地方

- **“只留会改变决策的话。”** 这是一条很好用的删减标准。读到这句后行为会不会变？不会就删。
- **默认不写理由。** 和一般文档写作的习惯相反。skill 的读者是模型，规则清楚就够了，理由只在规则看起来反直觉时才需要。
- **重复遇到的工作流要沉淀成 skill。** 剧本最后一句把“发现新 skill”也变成了 Agent 的职责。

## 中文译文

### 编写或修改 skill

**skill 的文字归你。**

1. 用 **create-skill** skill（Cursor 内置的、用于编写 SKILL.md 文件的 skill）。
2. 校验这个 skill：frontmatter 有 `name` 和 `description`，引用的文件存在，跨 skill 的链接能解析。
3. 如果是结构性的，写测试用例。主观的就跳过。
4. 执行 [**开 PR**](/playbooks/opening-a-pr)。

拿不准就删。只保留会改变决策的文字。告诉它做什么，跳过理由。只有规则没有理由会让人困惑时才解释。语气和范围相称。按 [**encode-lessons-in-structure**](/principles/encode-lessons-in-structure) 原则 skill，指向结构性的来源（类型、README、配置）。按路径把工作交给其他 skill。不要复述。一个你反复遇到、却还没被沉淀下来的工作流，就提议写一个新 skill。

**回复：** skill 的摘要，关键的设计决定，校验记录。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/authoring-a-skill.md）
<<< @/upstream/skills/poteto-mode/playbooks/authoring-a-skill.md{md}
:::
