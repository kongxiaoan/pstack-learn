---
title: 自动驾驶（PR 栈）
---

# 自动驾驶（PR 栈） <Badge type="info" text="autopilot-stack" />

> 自动驾驶（全程）去掉合并这一步。构建并验证好 PR，交给操作者自己审、自己合；只有真正依赖另一个 PR 时才叠栈。

## 导读

### 它解决什么问题

有些改动你想让 Agent 通宵做完，但合并前想自己看一眼：涉及交互的、风险大的、或者你就是还不放心全自动。[自动驾驶（全程）](/playbooks/autopilot-full) 会一直合到底，这个剧本在“验证通过、CI 绿灯”那一刻停下，把 PR 交给你。

另一个区别是叠栈。全程版要求所有 PR 都从主干出发、互不依赖；这个版本允许一个 PR 建在另一个 PR 之上，但只限于它真的需要那份代码的时候。叠栈之后，下层 PR 有了新 head，上面的 PR 要跟着重新叠，用 `git patch-id` 判断结论是否保留。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：用户说“自动跑，但别合并”。
- 完整复用 [自动驾驶（全程）](/playbooks/autopilot-full)，只替换第 5 步（合并）和第 3 步（禁止叠栈）的一部分。
- 叠栈的 PR 按 [开 PR](/playbooks/opening-a-pr) 以父 PR 的分支为 base。
- 结论沿用规则来自 [上线](/playbooks/shipping) 的 patch-id 规则。操作者醒来后要合这组 PR 栈，可以接着跑上线剧本。

### 运作流程

1. 按全程版跑，但第 5 步换成“停在已验证”：每个 PR 在当前 head 上验证通过且绿灯后，交给操作者。交接后，没有操作者的指令谁也不推送。每次巡检的 prompt 都写上这个文件名，保证每次都看到“不合并”的规则。
2. 只在一个 PR 建在另一个 PR 之上时才叠栈。叠栈的 PR rebase 到父 PR 的分支，栈根 rebase 到主干；下层出新 head 时重叠上层，patch-id 没变的保留结论。

### 例子

操作者输入：

```text
/poteto-mode autopilot 这五个改动，但别合并，我明早自己合。
1. 新增 `Workspace` 数据模型
2. 工作区设置页（依赖 1）
3. 工作区成员邀请（依赖 1）
4. 修复通知时间显示的时区错误
5. 升级 eslint 到 9
```

Agent 的做法：

- 4、5 和其他改动没有代码依赖，各自从主干出发。2、3 需要 1 的数据模型，以 1 的分支为 base 叠栈；1 作为栈根 rebase 到主干。
- 半夜 swarm 验证 1 时发现一个迁移脚本的问题，1 修复后有了新 head。2 和 3 重新叠到新的 1 上。2 的 `git patch-id` 没变，保留 PASS；3 因为解决了一个冲突，patch-id 变了，派一个验证者重新验证。
- 每小时一次的 `/loop` 巡检 prompt 里都写着 `playbooks/autopilot-stack.md`，没有任何一次巡检去合并。
- 五个 PR 都在当前 head 上验证通过、CI 绿灯后，交接给操作者，之后不再推送。

早上的回复：列出 5 个 PR 和各自的结论（全部 PASS，3 号是重新验证后的 PASS），说明 2、3 叠在 1 上，没有提到“合并了什么”，因为什么都没合并。

### 值得学的地方

- **用“替换步骤”的方式复用剧本。** 整个剧本只有两条，靠“用 X 代替第 N 步”来改造全程版。规则只写一份，改动一目了然。
- **把规则写进每次巡检的 prompt。** 长时间运行中，`/loop` 的每次唤醒可能看不到原始上下文。让每次巡检的 prompt 都点名这个文件，“不合并”的规则才不会在半夜丢掉。
- **叠栈要有理由。** 默认独立，只有真实依赖才叠。这样大部分 PR 仍然可以单独审、单独合。

## 中文译文

### 自动驾驶（PR 栈）

跑 [自动驾驶（全程）](/playbooks/autopilot-full) 剧本，但不合并。

1. **用“停在已验证”代替第 5 步。** 当每个 PR 在当前 head 上已验证且绿灯时停下，然后把这些 PR 交给操作者。交接之后，没有操作者的指令，谁也不推送。每次 loop 巡检的 prompt 都点名这个文件，这样每次巡检都能看到“不合并”的规则。
2. **只有一个 PR 建立在另一个 PR 之上时，才把它叠进栈。** 这是第 3 步唯一的例外。按 [`playbooks/opening-a-pr.md`](/playbooks/opening-a-pr)，用另一个 PR 的分支代替主干作为这个 PR 的 base。代替第 2 步里 rebase 到主干的做法，每个 PR rebase 到它父 PR 的分支上，栈根 rebase 到主干。下层 PR 有了新 head，就重新叠它上面的 PR；重新叠完之后 `git patch-id` 没变的 PR，保留它的结论。

**回复：** 列出每个 PR 及其结论，代替“合并了什么”。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/autopilot-stack.md）
<<< @/upstream/skills/poteto-mode/playbooks/autopilot-stack.md{md}
:::
