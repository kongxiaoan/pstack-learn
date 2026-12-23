---
title: 清理 worktree
---

# 清理 worktree <Badge type="info" text="worktree-cleanup" />

> 磁盘满了，清理已合并或被遗弃的 worktree 和过期的 iOS 模拟器，每一步都有安全闸门。

## 导读

### 它解决什么问题

pstack 的工作方式会产生大量 worktree：每个 PR 一个，arena 和 swarm 的每个候选一个，复现一个。时间一长，磁盘被几十个 worktree 和它们的 `node_modules`、构建产物吃满。让 Agent 清理，风险在于删错：手打的路径漏掉了藏在 `.cursor/worktrees/` 下的那些；看着“已合并”就删，却是用户置顶的聊天正在用的；删掉了一个有未提交修改的 worktree，工作永久丢失。

这是 pstack 里唯一一个会删除用户状态、而且没有代码审查兜底的剧本，所以它把闸门写在了步骤里：用脚本审计，不手打路径；脚本给的分类只是建议，置顶和进行中的聊天才是真相；有未提交工作的必须停下来让人决定。

### 在 pstack 里的位置

- 由 [`/poteto-mode`](/entry/poteto-mode) 路由进来：用户说磁盘满了、要清理 worktree 或模拟器。
- 第 1 步的 [`scripts/worktree-audit.sh`](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/scripts/worktree-audit.sh) 是原则 [造杠杆](/principles/build-the-lever) 的产物；从 `git worktree list` 读路径而不手打，是 [把教训写进结构](/principles/encode-lessons-in-structure)。
- 读 transcript 交给子代理，遵循 [守住上下文窗口](/principles/guard-the-context-window)；以置顶集合为准，遵循 [证明它能用](/principles/prove-it-works)。
- 是否暂停按 poteto-mode 的 Autonomy 一节：干净、已合并、没在用的直接做；有未提交工作或正在用的，暂停。
- 不开 PR。

### 运作流程

1. 记录 `df -h /`，跑审计脚本（转录扫描慢，放后台）。
2. 脚本的分类只是建议；从用户或侧边栏拿到置顶和进行中的聊天，逐个交叉核对。
3. 对需要核实的行，派子代理读 transcript，确认是否在用。
4. 不可逆的损失要暂停：`wip:N` 先给用户看 diff；`scratch:N` 可以删，但要列出文件名。
5. 删除确认过的集合，`git worktree prune`，再看一次 `df -h /`。
6. 清理模拟器和其他大户：测试用模拟器、不可用设备、旧运行时、`DerivedData`、Cursor 的快照、包管理器缓存。

### 例子

用户输入：

```text
/poteto-mode 磁盘只剩 8G 了，把没用的 worktree 和模拟器清一清。我在侧边栏置顶了 “auth 重构” 和 “Safari 登录修复” 两个聊天。
```

Agent 的做法：

1. `df -h /` 显示可用 8.1 GB。跑 `scripts/worktree-audit.sh -b origin/main ~/code/app`，脚本从 `git worktree list` 读到 34 个 worktree，转录扫描放到后台。
2. 脚本建议 21 个 `safe`、6 个 `verify-recent-chat`、4 个 `wip`、3 个 `scratch`。交叉核对置顶集合：`safe` 里有一个 `.cursor/worktrees/app/auth-arena-b`，属于“auth 重构”聊天派生的 arena 候选，名字从没出现在侧边栏，但在用。移出删除列表。
3. 对 6 个 `verify-recent-chat` 派子代理读 transcript：2 个属于正在进行的聊天，保留；4 个是两周前已结束的聊天，可以删。
4. 4 个 `wip`：给用户看每个的 diff。用户说 `wip:3` 的 `spike-graphql` 不要了，其余保留。3 个 `scratch` 列出文件名（都是 `*.log` 和 `tmp/`），直接删。
5. 对确认的 28 个路径逐个 `git worktree remove --force`，有两个目录因为 gitignore 掉的 `dist/` 残留，`rm -rf` 掉，然后 `git worktree prune`。
6. `xcrun simctl --set testing delete all` 清掉测试克隆，`xcrun simctl delete unavailable`，删掉两个旧的 iOS 运行时。用户之前说过要保留 pnpm 缓存，所以不动。

回复：`df -h /` 前 8.1 GB、后 63.4 GB，回收 55.3 GB；删除的 worktree 列表；保留的每个一行理由（比如 `auth-arena-b`：被置顶的“auth 重构”聊天在用）。

### 值得学的地方

- **工具的分类是建议，不是许可。** 剧本记下了一个真实的失误：脚本把用户置顶的 worktree 标成了 `safe`。所以人给出的置顶集合永远优先。
- **路径从 `git worktree list` 读，不手打。** 手打的路径会漏掉放在别处的 worktree。这是一次教训被编码成了脚本。
- **没有代码审查时，闸门就是审查。** 剧本最后一句点明了为什么这里的规则比其他剧本更保守。

## 中文译文

### 清理 worktree 和模拟器

1. 先做快照和审计。记下 `df -h /`，然后跑 [`scripts/worktree-audit.sh [-b <pr-base-ref>] [repo-path]`](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/scripts/worktree-audit.sh)（[principle-build-the-lever](/principles/build-the-lever)）。不带 `-b` 时，它对照 `origin/HEAD` 检查 `MERGED`，所以 PR 指向别的分支时，传 `-b origin/<branch>`。它从 `git worktree list` 读路径，从不手打，因为一个手打的 `myrepo-worktrees/x` 会漏掉放在 `.cursor/worktrees/myrepo/x` 的那个（[principle-encode-lessons-in-structure](/principles/encode-lessons-in-structure)）。它按大小、时间、合并状态、未提交的工作、PR 状态、最近碰过它的聊天，给每个 worktree 分类，然后建议一个分组。transcript 扫描很慢，放到后台跑。
2. 分组是建议，不是许可。置顶的和进行中的聊天才是真实产物（[principle-prove-it-works](/principles/prove-it-works)）。从用户或侧边栏拿到这个集合，逐个交叉核对候选项。这个工具曾经把用户置顶的一个 worktree 标成了 `safe`，所以以置顶集合为准。
3. 删除前核实使用情况。对每一行 `verify-recent-chat`，或者任何你拿不准的，并行铺开子代理去读 transcript，报告那个聊天是不是置顶或正在进行，以及它碰了哪些 worktree（[principle-guard-the-context-window](/principles/guard-the-context-window)，transcript 属于大块数据）。一个置顶的聊天会通过后台子代理在相邻的 worktree 里派生 arena 和复现用的树，即使它们的名字从没出现在侧边栏，它们也在使用中。每个子代理的推理档位按活来定，见 Subagents 一节。
4. 遇到不可逆的损失要暂停。`wip:N` 表示有 N 处被跟踪的未提交修改。先给出 diff，拿到决定，因为删除一个干净的 worktree 可以从它的分支恢复，未提交的工作却没了就是没了。`scratch:N` 是未跟踪的一次性文件，可以放心删，但要说出文件名。按 Autonomy 一节，干净、已合并、没在用的，直接做。`wip` 和正在用的，暂停。
5. 删除确认过的集合。逐个路径执行 `git worktree remove --force <path>`。如果目录因为被忽略的构建产物还残留着，`rm -rf` 它，然后 `git worktree prune`。分支引用还在，所以不会丢提交。用 `df -h /` 确认，再列一次。
6. 模拟器和其他可回收的东西。模拟器通常是第二大的收获。`xcrun simctl --set testing delete all`（XCTestDevices 的克隆），`xcrun simctl delete unavailable`，以及先 `xcrun simctl runtime list` 再 `runtime delete <id>` 删掉旧运行时。需要更多空间时：Xcode 的 `DerivedData` 和 `iOS DeviceSupport`，`~/Library/Application Support/Cursor`（`state.vscdb.backup`，以及 `snapshots/roots/<root>`，其中以你作为工作区打开过的某个文件夹命名的 `<root>` 会膨胀得很大），包管理器缓存（pnpm、uv、brew、yarn）。只清理用户没说要保留的缓存。

这是唯一一个会删除用户状态、却没有代码审查来接住失误的剧本，所以上面这些闸门就是审查。

**回复：** 前后两次的 `df -h /` 以及回收的空间，删掉的 worktree，以及每个被保留的 worktree 的一行理由（被哪个聊天使用中，或有未提交的工作）。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/worktree-cleanup.md）
<<< @/upstream/skills/poteto-mode/playbooks/worktree-cleanup.md{md}
:::
