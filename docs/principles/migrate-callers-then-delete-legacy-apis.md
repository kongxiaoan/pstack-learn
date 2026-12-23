---
title: 先迁调用方，再删旧 API
---

# 先迁调用方，再删旧 API <Badge type="info" text="principle-migrate-callers-then-delete-legacy-apis" />

> 引入新的内部 API、旧调用方还在时，在同一波改动里把调用方迁完，把旧 API 删掉，不保留兼容层。

## 导读

### 它解决什么问题

“先加新 API，旧的标个 `@deprecated`，以后慢慢迁”，这个“以后”通常不会来。一年后代码库里有两套 API，新人不知道该用哪个，每个 bug 要修两遍，兼容层本身还会长出自己的 bug。

对内部 API 来说，这种渐进迁移的理由大多不成立：所有调用方都在同一个仓库里，你能看到，也能改。既然能一次改完，就一次改完。

### 在 pstack 里的位置

它属于 Architecture 组。[Refactoring 剧本](/playbooks/refactoring) 第 5 步直接引用：“API 重塑时，在同一波里迁移所有调用方并删掉旧 API”。它和 [面向终态执行](/principles/outcome-oriented-execution) 是一对：那条讲迁移时不要为中间状态写兼容代码，这条讲 API 层面的具体做法。用工具做迁移时，配合 [造杠杆](/principles/build-the-lever) 写一个 codemod。

### 一点说明：叶子文件只剩补充条款

叶子 `SKILL.md` 正文只有一条关于测试的做法和三条适用条件。主规则在 `description` 里：同一波迁移调用方、删除旧 API，不保留兼容层。适用条件很重要：有外部用户依赖向后兼容的公开 API，不适用这条。

### 对照：违反 vs 遵守

场景：`getUser(id, includeProfile?: boolean)` 这种布尔参数让调用方很难读懂，要拆成两个函数。

违反：新函数加上了，旧函数变成转发层，留着“以后删”。

```ts
/** @deprecated 用 getUser / getUserWithProfile */
export function getUserLegacy(id: string, includeProfile = false) {
  return includeProfile ? getUserWithProfile(id) : getUser(id);
}
export function getUser(id: string): Promise<User> { /* ... */ }
export function getUserWithProfile(id: string): Promise<UserWithProfile> { /* ... */ }

// 测试里还留着：
it('passes includeProfile to the query builder', () => { /* 断言内部参数 */ });
```

遵守：一个 PR 里完成三件事。

```ts
// 1. 新 API
export function getUser(id: UserId): Promise<User> { /* ... */ }
export function getUserWithProfile(id: UserId): Promise<UserWithProfile> { /* ... */ }

// 2. codemod 迁移全部 23 个调用点：
//    getUser(x, true)  -> getUserWithProfile(x)
//    getUser(x, false) / getUser(x) -> getUser(x)
// 3. 删除旧签名；测试改为断言新契约：
it('getUserWithProfile returns the profile', async () => {
  expect((await getUserWithProfile(seededId)).profile.name).toBe('Ada');
});
// 删掉只在验证“includeProfile 被传给 query builder”的测试
```

PR 合入后，代码库里只有一套 API。

### 一个场景

用户输入：

```text
/poteto-mode 把内部的 EventBus.emit(name, payload) 换成类型安全的 bus.publish(event)。
```

Agent 的做法：它先确认 `EventBus` 只在本仓库内部使用、没有发布成 npm 包（满足适用条件）。然后写 codemod 迁移全部 41 个调用点，删除 `emit`，把测试改成断言订阅者收到的事件。整个改动放在一个 PR 里。回复里点名这条原则，说明它改变的决定：没有保留 `emit` 作为兼容转发层。

### 值得学的地方

- 适用条件写得清楚，这条原则知道自己的边界。对外的公开 API 要走正常的废弃流程。
- 关于测试的那一条容易被忽略：只保护旧实现细节的测试，迁移后应该删掉，否则它们会阻碍下一次重构。
- “同一波”这个说法比“尽快”具体。它的意思是：旧 API 删除不应该是一个单独排期的任务。

## 中文译文

原文 frontmatter：

| 键 | 内容 |
|---|---|
| `name` | `principle-migrate-callers-then-delete-legacy-apis` |
| `description` | 引入新的内部 API、而旧的调用方还在时，用这条。在同一波（wave）里迁移调用方、删除旧 API，不要保留兼容层。 |
| `disable-model-invocation` | `true` |

### 先迁调用方，再删旧 API

- 更新测试，让它们断言新的契约；只保护重构前实现细节的测试，删掉

**什么时候适用：**

- 没有外部用户依赖向后兼容
- 项目能承受一次协调好的破坏性变更
- 新 API 是简化或重构工作的一部分

## 英文原文

::: details 展开英文原文（skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md）
<<< @/upstream/skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md{md}
:::
