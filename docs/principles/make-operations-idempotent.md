---
title: 让操作幂等
---

# 让操作幂等 <Badge type="info" text="principle-make-operations-idempotent" />

> 会遇到崩溃、重启和重试的命令、生命周期步骤和处理循环，要设计成不管跑几次、上次停在哪里，最后都收敛到同一个正确的终态。

## 导读

### 它解决什么问题

[指南首页](/guide/) 举的第一个例子就是这类 bug：“重试落在运行中途时，导出会写出重复的行”。导出任务跑到一半被杀掉，重试从头再来，前半部分的行就写了两遍。类似的还有：迁移脚本跑一半失败，再跑时“表已存在”报错；部署脚本留下一个锁文件，下一次部署以为还有人在跑，永远卡住。

Agent 写的自动化尤其需要这个属性。pstack 的很多工作是无人值守的（[睡觉时让工作接着跑](/guide/07-overnight)），中途被打断、重来是常态，不是例外。

### 在 pstack 里的位置

它属于 Architecture 组。在 `poteto-mode` 的索引里，触发场景是“设计会在崩溃和重试中运行的命令、生命周期步骤或循环”。[造杠杆](/principles/build-the-lever) 要求工具“可以安全地重跑”，靠的就是这条。

### 怎么用

1. 每一步都从现存状态推导：读当前状态，和目标比较，只应用差异。
2. 运行留下的东西（锁、临时文件、半条记录、认领的任务）要能被下一次运行认出“已过期”。比如锁里写上进程 ID 和心跳时间。
3. 写文件时先写临时路径，再 rename 到位。rename 是原子的，读的人要么看到旧文件，要么看到完整的新文件。
4. 用原文的检验问自己：跑两次会怎样？在每个可能的位置崩溃会怎样？答案取决于留下了什么，就加一个对账步骤。

### 对照：违反 vs 遵守

场景：把订单导出成 CSV，分批写入。

违反：从“我打算做什么”出发，边处理边追加。

```ts
async function exportOrders(outPath: string) {
  for await (const batch of fetchOrderBatches()) {
    await fs.appendFile(outPath, toCsv(batch)); // 中途崩溃后重跑：前面的批次再追加一遍
  }
}
```

遵守：先写临时文件，完成后 rename；重跑时临时文件被覆盖，最终文件要么是旧的，要么是完整的新文件。

```ts
async function exportOrders(outPath: string, runId: string) {
  const tmp = `${outPath}.${runId}.tmp`;
  await fs.writeFile(tmp, CSV_HEADER);               // 覆盖写，不是追加：上次的残留被清掉
  for await (const batch of fetchOrderBatches()) {
    await fs.appendFile(tmp, toCsv(batch));
  }
  await fs.rename(tmp, outPath);                      // 原子替换
}

// 启动时的对账：清理上次崩溃留下的、不属于本次运行的临时文件
async function reconcile(dir: string, runId: string) {
  for (const f of await fs.readdir(dir)) {
    if (f.endsWith('.tmp') && !f.includes(runId)) await fs.rm(path.join(dir, f));
  }
}
```

写数据库时同理：用 `INSERT ... ON CONFLICT (order_id) DO UPDATE` 代替单纯的 `INSERT`，按业务主键收敛。

### 一个场景

用户输入：

```text
/poteto-mode 写个脚本，给所有还没有默认头像的用户生成一个头像并上传到对象存储。
```

Agent 的做法：脚本每次启动都先查“还没有头像的用户”，而不是读一个“上次处理到第几个”的游标文件；上传时用确定的对象 key（`avatars/<userId>.png`），重复上传只会覆盖；数据库里只有在上传成功后才写入头像 URL。它在回复里说明测过两种情况：完整跑两次（第二次处理 0 个用户），以及在处理到一半时 `kill -9` 再重跑（结果和一次跑完一样）。回复里点名“让操作幂等”，说明它改变的决定：没有用游标文件记录进度。

### 值得学的地方

- “从现存的状态推导，而不是从上一次运行打算做什么推导”，这句话本身就是声明式系统（Kubernetes 控制器、Terraform）的核心思想。
- 对残留物的要求很严格：证据必须“无论上一次停在哪里都成立”。只靠“锁文件存在”判断不够，因为进程可能已经死了。
- 检验问题“如果在每一个可能的位置崩溃”逼你逐行想，而不是只想“正常跑完”和“完全没跑”两种情况。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-make-operations-idempotent` |
| `description` | 设计会在崩溃、重启和重试中运行的命令、生命周期步骤或处理循环时，用这条。不管之前的运行做到哪一步，都收敛到同一个终态。 |
| `disable-model-invocation` | `true` |

### 让操作幂等

把每个会改变状态的操作都设计成：不管跑多少次、上一次停在哪里，都收敛到正确的状态。

每一步都从现存的状态推导，而不是从上一次运行打算做什么推导。读当前状态，和目标比较，只应用差异。

一次运行留下的任何东西（锁、临时文件、写了一半的记录、被认领的任务），下一次运行都必须能认出它已经过期，而且依据的证据要在上一次运行可能停下的任何位置都成立。先写到临时路径，再 rename 到位。

检验：这个跑两次会怎样？如果上一次运行在每一个可能的位置崩溃，又会怎样？如果答案取决于留下了什么，就加一个对账（reconciliation）步骤。

## 英文原文

::: details 展开英文原文（skills/principle-make-operations-idempotent/SKILL.md）
<<< @/upstream/skills/principle-make-operations-idempotent/SKILL.md{md}
:::
