---
title: 上线
---

# 上线 <Badge type="info" text="shipping" />

> 一组 PR 栈都绿了，要合入。先让没写代码的代理逐个独立验证，再从底部开始，只合入连续通过验证的那一段，合入过程中不碰栈。

## 导读

### 它解决什么问题

“CI 全绿了，合吧”是最常见的上线方式，也是最容易出事的。CI 只跑测试，不像用户那样实际用一遍。作者自己验证，只会验证自己想做的东西。PR 栈还有特有的坑：中间一层 rebase 后，上面每个 PR 的 SHA 都变了，但没有任何检查失败，旧的验证结论到底还算不算数？GitHub 上 base 还是父分支的 PR，合并时会合进父分支而不是主干；合并命令返回成功，可能只是进了合并队列。

这个剧本的规则是：每个 PR 由一个没写过代码的云端代理独立验证，给出 `PASS`、`PASS+NOTES` 或 `FAIL`；从栈底往上走，遇到第一个没通过的就停，下面这一段才能合；用 `git patch-id` 判断旧结论是否还覆盖当前代码；一个一个从下往上合，每次合完读回 PR 状态确认真的合进了主干；合入过程中除了必要的“下一个 PR 移到主干”外，不碰任何分支。

### 在 pstack 里的位置

- poteto-mode 规定：合入一组已经绿灯的 PR 栈，走这个剧本。
- 通常接在 [盯 PR](/playbooks/babysit) 之后：盯 PR 推到可合并，这里负责验证和合入。
- 验证代理用 `cursor-team-kit` 的操控 skill（`control-ui` / `control-cli`）。
- 合入过程用 [`watch-pr`](https://github.com/cursor/plugins/blob/main/pstack/skills/poteto-mode/scripts/watch-pr) 的 `--queued-stack` 模式在 `/loop` 下盯着。
- [自动驾驶（全程）](/playbooks/autopilot-full) 借用这里的 patch-id 规则，判断一个验证结论能不能沿用到新 head。
- 背后的原则：[证明它能用](/principles/prove-it-works)、[按可验证单元排序](/principles/sequence-verifiable-units)。

### 运作流程

1. 确定代码托管工具（默认 `gh`，有 Origin 就用 Origin），每个 PR 派一个独立验证代理。
2. 从最底下未合并的 PR 往上走，遇到第一个没有 PASS 的就停，下面是可合入的一段，最上面那个是“天花板”。
3. 用 `git patch-id` 对比结论时的 SHA 和当前 head，确认结论还描述当前代码。
4. 从下往上一个一个合；读回 PR 确认合入；把下一个 PR 的 base 改到主干，移动补丁，`--force-with-lease` 推送。
5. 合入过程中不碰栈，用 watcher 盯到天花板。
6. 到天花板就停。

### 例子

用户输入：

```text
/poteto-mode #510 到 #514 这五个栈起来的 PR 都绿了，合进去吧。
```

Agent 的做法：

1. `command -v origin` 没找到，用 `gh`，记录下来。为五个 PR 各派一个云端验证代理，每个在父分支和 head 上用 `control-ui` 实际操作一遍新功能。结果：#510 `PASS`，#511 `PASS+NOTES`（某个按钮文案有拼写错误，不阻塞），#512 `FAIL`（在空状态下页面报错），#513 `PASS`，#514 `PASS`。
2. 从 #510 往上走，#512 是第一个没通过的。可合入的一段是 #510、#511，天花板是 #511。#513、#514 虽然通过，但依赖 #512 的代码，要等。
3. #511 的结论是两小时前做的，之后 #510 rebase 过一次。比较 patch-id：一致，结论有效。
4. `gh pr merge 510 --squash`，然后 `gh pr view 510 --json state,mergedAt,baseRefName`，确认 `MERGED`、base 是 `main`。把 #511 的 base 改成 `main`，把补丁移到合并结果上，`--force-with-lease` 推送；patch-id 没变，结论仍有效；等 CI 绿后合入，再读回确认。
5. 期间用 `watch-pr --queued-stack --stack-prs 510,511` 在 `/loop` 下盯着，直到报告 `COMPLETE`。
6. 到 #511 停。

回复：可合入的一段和天花板（#510–#511），每个 PR 的结论和出处，合入了什么以及怎么确认的（读回状态），下一个缺口需要什么（#512 修复空状态报错后重新验证，#513、#514 再走一遍第 1 步）。

### 值得学的地方

- **验证者必须不是作者。** “作者只会检查自己想做的东西”，所以绿灯 CI 和机器人的批准都不算结论，因为它们都没有像用户那样把改动跑一遍。
- **结论绑定补丁，不绑定提交。** 用 `git patch-id` 判断 rebase 之后结论是否还有效，既避免每次 rebase 都重新验证，也避免拿旧结论给新代码背书。连“只有测试或文档不同时什么算噪音”都定义清楚了。
- **读回状态，不信命令返回值。** 合并命令说成功，可能只是进了队列；auto-merge 被请求不等于已合并。

## 中文译文

### 上线

**合入的东西归你。每个 PR 独立验证，只从底部合入通过验证的那一段，然后别碰这组 PR 栈。**

1. **确定代码托管工具（forge），然后在每个 PR 合入前独立验证它。** 默认用 GitHub CLI（`gh`）。如果 `command -v origin` 成功、而且 Origin 能解析这个仓库，所有 PR 操作都用 `origin pr`。否则继续用 `gh`，并记录这次回退。从不要求 Graphite（`gt`）。每个 PR 一个验证者，每个都是一个 Cursor 云端代理，用对应的操控 skill（比如 `cursor-team-kit` 里的 `control-ui` 或 `control-cli`）像用户那样运行这个改动，对比父提交和 head，并在那个 PR 上发出 `PASS`、`PASS+NOTES` 或 `FAIL`。只有没写这份代码的代理给出的结论才算数，因为作者检查的是它本来想做的东西。绿灯的 CI 和批准的机器人评审都不是结论，因为二者都没有像用户那样运行这个改动。
2. **只合入从底部开始、连续通过验证的那一段。** 从最低的未合并 PR 往上走，停在第一个没有 `PASS` 或 `PASS+NOTES` 的 PR。它下面的 PR 就是这一段，最上面那个是天花板。一个已验证的 PR 如果在未验证的 PR 上面，就得等，因为没有下面的代码它没法合入。如果某个 PR 的分支既不包含也不需要那部分代码，它可以移到主干上单独合入。但它需要一个新结论，因为旧结论运行时下面有那部分代码，而主干上没有。
3. **重新确认结论还描述着当前代码。** 一个结论覆盖的是一份补丁，而一次链式 rebase 会把它上面的每个 PR 移到新的 SHA，却不会让任何检查失败。在信任一个较早的结论之前，比较结论所在 SHA 和当前 head 的 `git patch-id`。当两份补丁只在测试、文档或 lint 配置上有差异时，如果某个验证通道（lane）所运行的东西在两个 SHA 上构建结果相同（噪音除外），这个通道的结果仍然成立。噪音指的是：在验证 SHA 上构建两次也会出现的差异，或者嵌入的提交 SHA。报告每一种噪音及其文件，让读者能核对这个判断。改动本身仍然要做新的检查和评审，因为旧结论从没看到过它。没有构建产物的通道，比如开发服务器，没法证明这一点，所以要重跑；其他跑偏了的东西也要重新验证。
4. **从下往上合入，一次一个 PR。** 永远合并这一段里最低的未合并 PR，用 `origin pr merge <pr>` 或 `gh pr merge <pr> --squash`。在 Origin 上，这条普通命令会把你指定的 PR 下面的所有 PR 一起合并；在 GitHub 上，base 仍然是父分支的 PR 会合并进那个分支，而不是主干。读回 PR 来确认结果（`origin pr view <pr>` 或 `gh pr view <pr> --json state,mergedAt,baseRefName`），因为当合并队列只是把 PR 排进了队列时，合并命令也可能报告成功，而请求了自动合并也不等于已经合并。一个已合入的 PR 读出来是已合并、base 是主干，而不是它父 PR 的分支。只在结论覆盖当前 head 的 PR 上开启 `--auto`（Origin 的 merge-when-ready 或 GitHub 的 auto-merge），因为它会合入任何准备好的 head。一次合并落地后，把 base 是已合并分支的那个 PR 的目标改成主干（`origin pr edit <pr> --base <trunk>` 或 `gh pr edit <pr> --base <trunk>`），把它的补丁移到合并结果上，用 `--force-with-lease` 推送。结论覆盖的是补丁，不是提交，所以由第 3 步的 patch-id 规则决定结论是否仍然有效。等它的检查通过、结论仍然有效，就合并它。
5. **合入期间别碰这组 PR 栈。** 第 4 步里移动下一个 PR，是唯一允许的对分支或 base 的改动，因为一次合并会合入它的分支和 base 在那一刻所包含的一切，不管有没有结论。在 GitHub 上，在 `/loop` 下用 `scripts/watch-pr/watch-pr --queued-stack` 盯着这一段，直到它在天花板处报告 `COMPLETE`。在 `--stack-prs` 里按从下到上的顺序传入这一段的 PR 编号，每次重启 watcher 时都传同一个列表。在 Origin 上，每次 `origin pr checks <pr> --watch` 返回时，用 `origin pr view <pr> --checks` 重新读当前 PR，直到天花板读出来是已合并。父 PR 合并后 base 移到主干，这是预期行为，不是需要修复的损坏。如果某次合并卡住了，改动任何东西之前先弄清原因。
6. **到天花板就停。** 扩展这一段需要新的结论，所以那是重新从第 1 步走一遍。

**回复：** 已验证的这一段及其天花板，每个 PR 的结论和给出结论的代理，合入了什么、你怎么确认的，以及下一个缺口需要什么。

## 英文原文

::: details 展开英文原文（skills/poteto-mode/playbooks/shipping.md）
<<< @/upstream/skills/poteto-mode/playbooks/shipping.md{md}
:::
