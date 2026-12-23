---
title: 生成验证 skill
---

# 生成验证 skill <Badge type="info" text="create-verification-skill" />

> 给项目生成一个本地的 `verify-<app>` skill，让 Agent 能像用户那样启动、操作你的应用并留下证据。项目里还没有任何脚本化手段证明“改动真的能用”时，用它。

## 导读

### 它解决什么问题

pstack 反复强调“证明它能用”（[Prove It Works](/principles/prove-it-works)）：改完代码不能拿“编译通过”“测试绿了”当结论，要在真实的应用上把功能走一遍。可问题是，Agent 每次接手一个陌生仓库，都要重新摸索：应用怎么启动？端口是多少？要不要种子数据？用什么工具点按钮？证据存哪儿？这些摸索很贵，而且每次结论都不一样。结果往往是 Agent 偷懒，回到“build 通过了，应该没问题”。

这个 skill 把摸索做一次，固化成项目里的一个 skill：`.cursor/skills/verify-<app>/`。以后任何 Agent 冷启动读它，就知道怎么启动、怎么体检、怎么操作、拿什么当证据、怎么收尾。

### 四个验证 skill 的关系 {#four-verification-skills}

pstack 里有四个名字很像的 skill，按两个维度排开：

| | 生成（第一次） | 维护（代码变了之后） |
|---|---|---|
| 普通验证：把真实应用跑起来，像用户那样操作 | `create-verification-skill`（本页） | [`maintain-verification-skill`](/skills/maintain-verification-skill) |
| 形式化验证：用模型检查器、证明器等，证明某个性质在所有情况下成立 | [`create-formal-verification-skill`](/skills/create-formal-verification-skill) | [`maintain-formal-verification-skill`](/skills/maintain-formal-verification-skill) |

- **普通验证 vs 形式化验证**：普通验证回答“这个功能现在在真实应用里能不能走通”，证据是截图、终端记录、存下来的数据。形式化验证回答“某个承诺在所有执行顺序、所有输入下是否都成立”，比如“同一个任务永远不会被同时执行两次”，证据是模型检查或证明的结果。前者覆盖面广但只看到你走过的路径，后者覆盖面窄（一个性质）但穷尽。
- **生成 vs 维护**：生成器只跑一次，产出一个项目本地 skill，并且自己先跑通一遍才交付。维护器定期跑，检查那个本地 skill 有没有跟代码脱节。普通验证的脱节叫功能地图跑偏（地图上写的功能、入口、选择器跟应用对不上了）；形式化验证的脱节更危险：模型描述的是已经不存在的代码，检查却还在通过。
- 四个 skill 都不是给人直接用的工具，而是“生成 skill 的 skill”或“维护 skill 的 skill”。真正干活的是它们产出的 `verify-*` skill，后续由 [`/poteto-mode`](/entry/poteto-mode) 里的剧本（比如 [Bug 修复剧本](/playbooks/bug-fix)要求先复现）在验证步骤里调用。

### 在 pstack 里的位置

- [`/setup-pstack`](/skills/setup-pstack) 在收尾时检查项目里有没有 `verify-*` skill 或现成的 harness，没有就主动问一次要不要生成，用户同意就调这个 skill。
- [`/poteto-help`](/skills/poteto-help) 在用户问“怎么证明改动能用”而项目里没有验证 skill 时，会提到它。
- 它生成的 skill 交付后，本页第 5 步会把用户引向 [`/maintain-verification-skill`](/skills/maintain-verification-skill)。
- `disable-model-invocation: true`：Agent 不会自己加载它，只有用户输入 `/create-verification-skill` 才会运行。

### 运作流程

1. **审问仓库，不审问用户。** 从代码里找答案：用户接触的是哪个运行面（Web、CLI、桌面、API……）；本地怎么启动；能用什么程序化手段操作（优先现成的 Playwright、expect 脚本，再考虑通用方案）；能抓什么证据；能不能多开实例互不干扰。
2. **生成 skill。** 写 `SKILL.md`，必须带 frontmatter，必须有 Launch、Doctor、Drive、Evidence、Cleanup、Helpers 几节，每节都是这个仓库里真实的命令和选择器，不留占位符。
3. **铺功能地图。** 在 `features/` 下建一个 README 索引，再给最重要的 3 到 5 个功能各写一个文件，格式照 `references/feature-map-example/`。
4. **交付前自己跑一遍。** 按生成的 skill 启动、体检、操作一个功能、抓证据、清理，再确认证据还在。
5. **指向维护循环。** 告诉用户以后用 `/maintain-verification-skill` 保持地图准确。

### 一个例子

一个团队有个 Next.js + Postgres 的工单系统，仓库里只有单元测试。

用户输入：

```text
/create-verification-skill
```

Agent 读 `package.json`、`docker-compose.yml`、README，发现：主运行面是 Web UI，`pnpm dev` 起在 3000 端口，数据库靠 `docker compose up db` 起，初始化脚本会建表和种子用户；仓库里已经有 Playwright 配置但没写几个用例。它选择基于 Playwright 写驱动脚本，并发现 3000 端口写死了，两个实例没法同时跑，于是在生成的 skill 里明写“不要驱动不是本次运行启动的实例”。

产出大致是：

```text
.cursor/skills/verify-tickets/
  SKILL.md            # Launch / Doctor / Drive / Evidence / Cleanup / Helpers
  scripts/drive.mjs   # 可执行，SKILL.md 里写了调用方式
  features/
    README.md         # 基线前提、操作约定、证据标准、功能索引
    create-ticket.md
    assign-ticket.md
    search.md
```

然后它真的跑一遍：起数据库，等到“种子用户能登录”而不是“端口有响应”才算就绪，跑 doctor，按 `create-ticket.md` 新建一张工单，截图加 ARIA 快照，再从列表页重新打开确认落库，最后清理实例，检查 `artifacts/` 下的证据还在。中途发现 doctor 把“DB 健康检查通过”当成就绪，而初始化脚本其实还在跑，于是修正 Launch 一节，再跑一遍。

### 值得学的地方

- **写给冷启动的 Agent 看。** 原文开头就定调：产出的读者是一个“任务进行到一半、从没见过这个应用”的 Agent。所以一切都要具体：真实命令、真实选择器、明确的“就绪”信号。写给人看的文档可以含糊，写给 Agent 的不行。
- **交付物必须被执行过。** “一个从没被执行过的 skill 是草稿，不是交付物。”生成器自己先当一次用户，连“清理会不会把证据删掉”都要验证。这条可以直接搬到任何“生成脚本／生成配置”的工作里。
- **证据标准写进 skill 本身。** 走真实用户路径，不走测试专用接口；既抓动作也抓结果状态；连副作用（写了文件、插了行）一起验；dry-run 要观察它实际跳过了什么，而不是相信它的名字。这些标准让后续 Agent 很难“糊弄式验证”。

## 中文译文

| 字段 | 内容 |
|---|---|
| `name` | `create-verification-skill` |
| `description` | 生成一个项目本地的验证 skill，像用户那样驱动（drive）你的应用。任何语言、框架、平台都适用。用于 `/create-verification-skill`、“给这个仓库做一个操控 skill（control skill）”，或者项目没有任何脚本化手段证明 UI／CLI／服务行为的时候。 |
| `disable-model-invocation` | `true`（模型不会自动调用，只能由用户输入命令触发） |

# 生成一个验证 skill

每个正经项目都需要一种脚本化的手段，去驱动真实的应用、证明它的行为：把它启动起来，像用户那样把某个功能走一遍，再抓下证据。这个 skill 把这件事生成为一个项目本地 skill（`.cursor/skills/verify-<app>/`），按这个仓库量身定做。生成器的产出是写给下一个 Agent 的，不是写给人的：读它的 Agent 是冷启动的，正做到任务一半，从没见过这个应用。

## 1. 审问仓库，不审问用户

下面这些问题从代码库里找答案。只有观察不到的，才去问用户：

- **运行面（Surface）：** 用户实际接触的是什么？Web UI、CLI／TUI、桌面应用、API、移动应用，还是一个库？一个仓库可能有好几个；挑主要的那个，其余的记下来。
- **运行（Run）：** 应用在本地怎么启动？优先用仓库自己写在文档里的开发命令（包脚本、Makefile、README 的快速上手）。记下端口、环境变量、种子数据、认证方式。
- **驱动（Drive）：** Agent 怎么用程序和它交互？先找现成的 harness（驱动应用的脚本工具）：Playwright／Cypress 用例、expect 脚本、PTY 辅助工具、能用 curl 调的接口、调试端口。找不到，再挑一个通用方案：Web 和 Electron 用浏览器／CDP，CLI／TUI 用 tmux／PTY harness，服务用纯 HTTP。
- **观察（Observe）：** 能抓到什么证据？截图、终端记录、响应体、日志、退出码、数据库状态。
- **隔离（Isolate）：** 两个实例能不能并排跑（端口、数据目录、配置档）？不能的话，在生成的 skill 里写明：宁可拒绝同时驱动一个共享实例，也不要把用户的会话搞坏。

如果当前检出的代码原样构建不了或启动不了，先修好（或者把问题精确地报上来），再去生成；照着一个坏掉的基础写出来的 skill，教的是错的步骤。如果启动被一个无关紧要的缺失资源卡住（比如 API 根本不用的静态目录、一份示例配置），生成的 skill 可以自己把它建出来，明确标注为验证用的脚手架，并在清理时删掉。

## 2. 生成 skill

写 `.cursor/skills/verify-<app>/SKILL.md`。要带 YAML frontmatter：`name: verify-<app>`，以及一个 `description`，写明应用名、运行面、什么时候该用它。没有 frontmatter，这个 skill 永远注册不上。正文包含下面这些节，每一节都要基于审问时真正查到的东西（不留任何占位符）：

- **Launch（启动）：** 启动应用做验证的确切命令，以及怎么判断它已就绪（一行日志、一个提示符）。Launch 必须能从空数据目录走到可用状态，包括所有迁移和种子数据。就绪指的是可用，不只是有个进程在响应。数据库的健康检查可能已经通过，而它的初始化脚本还在跑。要写上拆除方法。对于短命的 CLI 或 TUI，没有需要保活的服务：启动就是一次性构建二进制（或安装依赖），然后每次驱动都在各自隔离的 PTY 或 tmux 会话里启动。
- **Doctor（体检）：** 一个只读检查，回答“这个实例值不值得驱动？”：进程在不在、版本／构建对不对、端口是不是我们占的、认证是否有效。只要有任何不对劲，Agent 先跑它。
- **Drive（驱动）：** harness 的操作方法，用这个仓库里真实的选择器／命令，不用示例。优先用稳定的定位方式（ARIA 标签、data 属性、提示符字符串、路由路径），不用坐标和 Tab 顺序。
- **Evidence（证据）：** 一份证明要抓什么、存到哪里。写明证明的标准：走真实的用户路径，不走内部 setter 或测试专用接口；抓下动作和由此产生的状态，不只是最后一屏；除了看得见的东西，还要验证副作用（写了文件、插了行、发了消息）；只有在生产环境本来就有一道边界把外部系统隔开的地方，才可以用 mock。如果安全的做法是 dry-run 或测试模式，要通过观察（文件、网络、git 引用）去核实它实际跳过了什么，而不是相信它的名字：有些 dry-run 照样会访问网络或打开浏览器。
- **Cleanup（清理）：** 怎么拆掉这次运行创建的实例。永远不要按进程名去杀进程；只杀你自己启动的。清理删掉的是实例和临时状态，绝不删证据：证明产物要在拆除后留下来，放在 skill 里写明的位置。
- **Helpers（辅助脚本）：** skill 附带的任何脚本都要可执行，并且在 skill 正文里给出调用方式。一个需要读者去逆向分析的辅助脚本，算不上辅助脚本。

## 3. 铺好功能地图

建 `.cursor/skills/verify-<app>/features/README.md`，再给你能识别出来的每个面向用户的功能各建一个文件（起步先做最重要的 3 到 5 个，从路由、命令、菜单或文档里找）。照着 [`references/feature-map-example/`](#reference-feature-map-example) 的形状来：一个 README 索引，每个功能一个文件。每个文件都从用户的视角回答：这个功能是什么，怎么到达它，怎么用 harness 驱动它，什么样的可观察终态能证明它可用。四个 H2 依次是 `Sub-features`、`How to get to it (user POV)`、`Driving it with <harness>` 和 `Gotchas`。如果种子数据缺了某条用户路径需要的前提，这条路径就报失败，原因写进该功能的 `Gotchas`。永远不要为了让它通过而削弱这条路径。这份地图是仓库持续维护的验证依据；如果地图列了好几个入口，只走了其中一个方便的入口，证明就是不完整的。

## 4. 交付前先证明生成的 skill 能用

按它自己的说明从头到尾跑一次：启动、体检、驱动一个地图里的功能（一个就够；地图的存在就是为了让以后的运行覆盖其余的）、抓证据、清理。清理之后，确认证据还在写明的位置——把证据吃掉的清理，这一步算失败。哪里失败就修哪里，并且每次失败的迭代之后也要跑一遍生成的清理，免得失败的尝试把进程和端口晾在那里。一个从没被执行过的生成 skill 是草稿，不是交付物。如果你是在真实目标的替身里证明的（用容器代替全新虚拟机，用本地栈代替远端栈），把替身做了而真实目标不会做的每一个准备步骤都列出来。这些步骤在真实目标上跑过一次之前，一直算未验证。

## 5. 提供维护循环

告诉用户用 `/maintain-verification-skill` 让地图随着应用变化保持准确。只有用户问起，才建议多久跑一次。

## 英文原文

::: details 展开英文原文（skills/create-verification-skill/SKILL.md）
<<< @/upstream/skills/create-verification-skill/SKILL.md{md}
:::

## reference：feature-map-example/README.md {#reference-feature-map-example}

这是一份示例功能地图的索引文件，虚构了一个叫 Notes 的笔记应用，配一个叫 `control-notes` 的驱动工具。生成器照这个形状写目标仓库的 `features/README.md`。

### 中文译文

# Notes 验证地图

这个目录是验证 Notes 面向用户行为的持续维护依据。驱动应用之前先读这份索引，然后把对应的功能文件当作操作手册。

## 基线前提

- 在 `http://127.0.0.1:4173` 启动 Notes，用一个一次性的数据目录。
- 设置 `NOTES_DATA_DIR=/tmp/notes-verify-$RUN_ID`，让并发的运行不共享状态。
- 种入标题为 `Quarterly plan` 和 `Grocery list` 的笔记。
- 把 `control-notes` 和 `notes` CLI 放到 `PATH` 上。
- 运行 `control-notes doctor`，要求它报出预期的 URL、数据目录和构建版本。
- 永远不要驱动不是本次验证运行启动的实例。

## 驱动约定

- 除非某个操作手册的前提另有说明，每个手册都从基线状态开始。
- 优先用 ARIA 角色和可访问名称，不用 CSS 选择器或 DOM 位置。
- 每条命令都按字面执行。引号里的名字和参数原样保留。
- 浏览器操作都通过 `control-notes browser` 执行。
- 终端操作都通过 `control-notes cli -- <command>` 执行。
- 改动数据之后，把种子数据恢复原样。清理时不要删掉证明产物。

## 证明与跳过的报告方式

- 抓下用户的动作和由此产生的状态，不只是最后一屏。
- UI 证明包括一份 ARIA 快照和一张能看出是哪个应用的截图。
- CLI 证明包括命令、stdout、stderr 和退出码。
- 改动数据的证明包括一次对存储值的只读复查（从另一个视图看）。
- 每个产物都要记下功能 ID 和所用的入口。
- 到达不了的路径，报告尝试过的命令和没满足的前提。
- 跳过的入口，不要报告成“已通过另一条路径验证”。

## 功能条目的约定

每个功能文件以一个 H1 标题和一段描述用户可见行为的文字开头。接下来恰好有四个 H2，顺序如下。

1. `Sub-features` 列出简短的 ID，每个行为一行。
2. `How to get to it (user POV)` 列出用户的每一个入口。
3. `Driving it with <harness>` 以 `Preconditions:` 开头，用带标签的条目，把每个用户动作和一条确切的命令、一个可观察的结果配成对。
4. `Gotchas` 列出会浪费一次验证运行或让它作废的坑。

地图里不写实现细节。只写用户路径、稳定的定位方式、需要的状态、命令和可观察的证明。

## 功能

- [新建笔记](#reference-create-note) 覆盖浏览器和 CLI 两种新建方式、取消、持久化和清理。
- [搜索笔记](#reference-search) 覆盖工具栏、键盘和 CLI 三种搜索，以及命中、无结果和清空三种状态。

### 英文原文

::: details 展开英文原文（skills/create-verification-skill/references/feature-map-example/README.md）
<<< @/upstream/skills/create-verification-skill/references/feature-map-example/README.md{md}
:::

## reference：feature-map-example/create-note.md {#reference-create-note}

### 中文译文

# 新建笔记

新建笔记让用户可以从浏览器或 CLI 保存一条带标题的笔记，取消一份没写完的草稿，并从另一个面向用户的视图确认笔记已保存。

## Sub-features（子功能）

- `create-open` 从每个浏览器入口打开一个空白编辑器。
- `create-save` 把标题和正文持久化。
- `create-cancel` 丢弃一份没写完的浏览器草稿。
- `create-cli` 从终端创建同样形状的笔记。

## How to get to it (user POV)（用户怎么到达这里）

- 在浏览器工具栏里点 `New note` 按钮。
- 焦点不在可编辑区域时，在浏览器里按 `n`。
- 在终端里运行 `notes create --title <title> --body <body>`。

## Driving it with control-notes（用 control-notes 驱动）

Preconditions（前提）：

- Notes 在 `http://127.0.0.1:4173` 运行正常。
- 没有标题为 `Release checklist` 的笔记。
- `control-notes doctor` 报出预期的 URL 和一次性数据目录。

- **打开编辑器。** 点 `New note`。运行 `control-notes browser click --role button --name "New note"`。出现一个名为 `Note editor` 的表单，焦点在 `Title` 文本框里。
- **输入内容。** 输入标题和正文。运行 `control-notes browser fill --role textbox --name "Title" --value "Release checklist"` 和 `control-notes browser fill --role textbox --name "Body" --value "Tag and publish"`。`Save note` 按钮变为可用。
- **保存笔记。** 点 `Save note`。运行 `control-notes browser click --role button --name "Save note"`。出现一个名为 `Note saved` 的状态提示，标题显示 `Release checklist`。
- **确认持久化。** 回到笔记列表，重新打开这条笔记。运行 `control-notes browser click --role link --name "All notes"` 和 `control-notes browser click --role link --name "Release checklist"`。编辑器里显示保存过的两个值。
- **取消草稿。** 新建一条笔记，输入 `Discard me`，点 `Cancel`。运行 `control-notes browser click --role button --name "New note"`、`control-notes browser fill --role textbox --name "Title" --value "Discard me"` 和 `control-notes browser click --role button --name "Cancel"`。回到笔记列表，列表里没有 `Discard me` 链接。
- **CLI 入口。** 再建一条笔记。运行 `control-notes cli -- notes create --title "CLI note" --body "Created from terminal" --format json`。退出码为 `0`，stdout 里有新笔记的 ID 和标题。
- **证明。** 从 `All notes` 重新打开两条保存的笔记。运行 `control-notes browser snapshot --aria --path artifacts/create-note/list.aria.txt` 和 `control-notes browser screenshot --path artifacts/create-note/list.png`。产物里能看到 `Release checklist` 和 `CLI note`。

## Gotchas（坑）

- 文本框有焦点时按 `n`，会输入这个字符，而不是打开新编辑器。
- 保存时标题会被去掉首尾空白。断言渲染出来的标题，不要断言草稿输入框里的值。
- 只有一个保存状态提示，不足以作为证明。要从列表里重新打开这条笔记。
- 做夹具清理时删掉 `Release checklist` 和 `CLI note`，但保留它们的证明产物。

### 英文原文

::: details 展开英文原文（skills/create-verification-skill/references/feature-map-example/create-note.md）
<<< @/upstream/skills/create-verification-skill/references/feature-map-example/create-note.md{md}
:::

## reference：feature-map-example/search.md {#reference-search}

### 中文译文

# 搜索笔记

搜索让用户可以按标题或正文文字找到笔记，查看一条命中的笔记，并区分“没有匹配”和“搜索不可用”。

## Sub-features（子功能）

- `search-open` 从每个支持的浏览器入口打开搜索。
- `search-match` 返回标题和正文的匹配，不改动笔记数据。
- `search-open-result` 在笔记编辑器里打开一条结果。
- `search-empty` 对没有匹配的查询，显示完整的空状态。
- `search-clear` 清掉查询，恢复“最近笔记”视图。
- `search-cli` 从终端返回同样的匹配笔记。

## How to get to it (user POV)（用户怎么到达这里）

- 在浏览器工具栏里点 `Search` 按钮。
- 焦点不在可编辑区域时，在浏览器里按 `/`。
- 在终端里运行 `notes search <query>`。

## Driving it with control-notes（用 control-notes 驱动）

Preconditions（前提）：

- Notes 在 `http://127.0.0.1:4173` 运行正常。
- 一次性数据目录里有 `Quarterly plan`，正文为 `Draft budget`。
- `control-notes doctor` 报出预期的 URL 和数据目录。

- **工具栏入口。** 点 `Search` 按钮。运行 `control-notes browser click --role button --name "Search"`。出现一个名为 `Search notes` 的对话框，焦点在它的搜索框里。
- **键盘入口。** 关掉对话框，让页面获得焦点，按 `/`。运行 `control-notes browser press --key "/"`。出现同一个对话框，页面上没有插入斜杠。
- **标题命中。** 输入 `quarterly`。运行 `control-notes browser fill --role searchbox --name "Search notes" --value "quarterly"`。`Search results` 列表里有 `Quarterly plan`，没有 `Grocery list`。
- **正文命中。** 把查询换成 `budget`。运行 `control-notes browser fill --role searchbox --name "Search notes" --value "budget"`。结果 `Quarterly plan` 仍然可见，并带一段正文命中的摘录。
- **打开结果。** 点 `Quarterly plan`。运行 `control-notes browser click --role link --name "Quarterly plan"`。对话框关闭，编辑器标题显示 `Quarterly plan`。
- **空状态。** 重新打开搜索，输入 `volcano`。运行 `control-notes browser fill --role searchbox --name "Search notes" --value "volcano"`。搜索完成后，出现一个名为 `No matching notes` 的状态提示。
- **清空查询。** 点 `Clear search`。运行 `control-notes browser click --role button --name "Clear search"`。搜索框变空，`Recent notes` 区域替换掉结果列表。
- **CLI 命中。** 从终端搜索。运行 `control-notes cli -- notes search "quarterly" --format json`。退出码为 `0`，stdout 里有一个对象，标题是 `Quarterly plan`。
- **CLI 未命中。** 搜索一个不存在的值。运行 `control-notes cli -- notes search "volcano" --format json`。退出码为 `0`，stdout 是 `[]`。
- **证明。** 抓下有结果时的状态。运行 `control-notes browser snapshot --aria --path artifacts/search/results.aria.txt` 和 `control-notes browser screenshot --path artifacts/search/results.png`。两份产物都能看出是 Notes、查询词和 `Quarterly plan`。

## Gotchas（坑）

- 编辑器或搜索框有焦点时按 `/`，会插入文字，而不是打开搜索。
- 结果在一小段防抖之后才更新。等结果列表或空状态出现，不要固定 sleep。
- 归档的笔记不在结果里，除非用户打开了 `Include archived`。
- CLI 默认输出给人看的格式。要稳定地断言，用 `--format json`。
- 打开一条结果会改变浏览器状态。证明下一个查询之前，先重新打开搜索。

### 英文原文

::: details 展开英文原文（skills/create-verification-skill/references/feature-map-example/search.md）
<<< @/upstream/skills/create-verification-skill/references/feature-map-example/search.md{md}
:::
