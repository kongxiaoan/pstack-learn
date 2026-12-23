---
title: 把工作排成可验证的单元
---

# 把工作排成可验证的单元 <Badge type="info" text="principle-sequence-verifiable-units" />

> 多步骤的工作拆成小单元，每个单元停在一个能检查的状态，当前单元不绿就不往前走。提交和 PR 按能自证的顺序交付：先失败的测试，再修复。

## 导读

### 它解决什么问题

“改完 30 个包再一起跑测试”是最常见的坏习惯。跑出 12 个失败时，你已经分不清哪个失败是哪一步引入的，也不知道是不是早在第 3 个包就走错了方向，后面 27 个都白做了。

Agent 更容易这样，因为它改得快，又倾向于把检查留到最后“一次性确认”。这条原则把检查塞进每一步之间。它还管交付的顺序：PR 里的提交要按一种能让评审者自己看出“这确实修好了”的顺序排列。

### 在 pstack 里的位置

它属于 Verification 组，是被剧本引用最多的原则。[Bug fix 剧本](/playbooks/bug-fix) 把“先提交失败的测试，再提交修复”称为这条原则的标准范例；[Feature](/playbooks/feature)、[Perf issue](/playbooks/perf-issue)、[Hillclimb](/playbooks/hillclimb)、[Autonomous run](/playbooks/autonomous-run)、[Multi-phase plan](/playbooks/multi-phase-plan)、[Refactoring](/playbooks/refactoring) 剧本都引用它；[`figure-it-out`](/skills/figure-it-out) 要求每个单元验证完再开始下一个，而不是把检查攒到最后。

注意它的 skill 名是 `principle-sequence-verifiable-units`，和标题 “Sequence Work into Verifiable Units” 对不上，这是 `poteto-mode` 索引里唯一单独注明名字的一条。

### 怎么用

1. 把工作拆成小单元。每个单元：已知良好的状态，一处改动，跑检查，继续。
2. 即使改动是脚本或 codemod 做的，每个单元的检查也要跑。
3. 交付时按“自证”的顺序排提交：失败的测试在修复之前，删除在重塑之前，基线在改动之前。
4. 每个提交都能单独合入，不依赖后面的提交才能通过检查。

### 对照：违反 vs 遵守

场景：把 30 个包从 CommonJS 迁到 ESM。

违反：

```bash
for p in packages/*; do npx cjs-to-esm "$p"; done   # 一次改完
pnpm -r build && pnpm -r test                        # 最后一起跑：12 个包失败，原因混在一起
git commit -am "migrate to esm"                      # 一个 3000 行的提交
```

遵守：

```bash
for p in packages/*; do
  npx cjs-to-esm "$p"
  pnpm --filter "./$p" build && pnpm --filter "./$p" test || { echo "FAILED at $p"; exit 1; }
  git add "$p" && git commit -m "build($(basename "$p")): migrate to esm"
done
```

第一个失败就停下，失败的原因只可能来自刚改的那个包。每个包一个提交，评审者可以逐个看，也可以单独回退。

交付顺序的例子，修一个 bug 的 PR：

```text
commit 1  test(export): add failing test for duplicate rows on retry   ← CI 红
commit 2  fix(export): write to temp file and rename                    ← CI 绿
```

评审者在 commit 1 上能看到测试确实失败，在 commit 2 上看到它通过。这个顺序本身就是证据。

### 一个场景

用户输入：

```text
/poteto-mode 把所有 moment.js 的用法换成 date-fns。
```

Agent 的做法：它先写了一个 codemod，按目录分 9 个单元执行。每个单元跑完 codemod 后，立即跑这个目录的类型检查和测试，通过才提交、才进入下一个目录。第 4 个目录失败了（有一处用了 moment 的时区插件），它在这里停下，单独处理完再继续。最后一个提交删除 `moment` 依赖。回复里点名这条原则，说明它改变的决定：按目录逐个验证，而不是一次跑完 codemod 再统一测试。

### 值得学的地方

- “括号”这个比喻很准：每个单元两头都是已知良好的状态，中间只有一处改动。
- “就算改动是工具做的，也要跑每个单元的检查”，堵住了“codemod 是确定性的，所以不用逐个检查”的想法。
- 它把提交顺序也当成证据的一部分。“先失败的测试，再修复”让评审者不用相信你的话。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-sequence-verifiable-units` |
| `description` | 用于多步骤的工作（批量清扫、迁移、一连串相似的修改），也用于你怎么叠提交和 PR。把工作拆成小单元，每个单元都停在一个可验证的状态，检查通过再做下一个，并按能向评审者自证的顺序交付。 |
| `disable-model-invocation` | `true` |

### 把工作排成可验证的单元

把工作排成小单元，每个单元都停在一个你能检查的状态。当前单元不绿，就不要往前走。

在批量清扫、迁移或一连串相似的修改里，每个单元都是一个括号（bracket）：已知良好的状态，一处改动，跑检查，继续。即使改动是工具做的，也要跑每个单元的检查。

按能证明这份工作的顺序交付：先失败的测试，再修复。先删减，再重塑。先基线，再处理组（treatment）。每个提交都能单独合入。

## 英文原文

::: details 展开英文原文（skills/principle-sequence-verifiable-units/SKILL.md）
<<< @/upstream/skills/principle-sequence-verifiable-units/SKILL.md{md}
:::
