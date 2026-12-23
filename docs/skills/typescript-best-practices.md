---
title: TypeScript 最佳实践
---

# TypeScript 最佳实践 <Badge type="info" text="typescript-best-practices" />

> 把“类型系统纪律”和“边界纪律”两条原则落到 TypeScript 的具体写法上：可辨识联合、品牌类型、构造式建模、`unknown` 代替 `any`、不用 `as`、穷尽检查等。读或改 `.ts`、`.tsx` 文件时用。

## 导读

### 它解决什么问题

Agent 写 TypeScript 的典型糙活：

- 用 `{ loading: boolean; data?: T; error?: string }` 这种“可选字段袋”表示状态，于是 `loading: true` 同时带 `error` 也能写出来。
- 外部数据一进来就 `as User`，类型检查形同虚设。
- 写一个只检查 `"id" in data` 的类型守卫，名字叫 `isUser`，实际什么都没验证。
- 到处 `arr[0]!`，空数组时直接崩。
- 新加一个 union 成员，十个 `switch` 漏处理，编译器一声不吭。

这些都能编译通过。这个 skill 给出一张规则表加一份示例代码，让 Agent 写出“非法状态根本写不出来”的类型。

### 在 pstack 里的位置

- 它是 [类型系统纪律](/principles/type-system-discipline) 原则的 TypeScript 落地版，第一句就要求先应用那条原则。边界校验部分对应 [边界纪律](/principles/boundary-discipline)。
- frontmatter 里有 `paths: ["**/*.ts", "**/*.tsx"]`，但同时 `disable-model-invocation: true`，官方指南说它不会自己加载，碰到 `.ts` 任务时要手动输入 `/typescript-best-practices`。
- 它是叶子 skill。规则表在 `SKILL.md`，示例代码在 `references/patterns.md`，两份都在本页翻译。

### 运作流程

它不是一个流程，而是一份对照表。用法：

1. 先读 [类型系统纪律](/principles/type-system-discipline)。
2. 写或审代码时对照规则表。
3. 拿不准某条怎么写，查 `patterns.md` 里对应小节的“Don't / Do”示例。
4. 重构掉一个 `as` 时，按 patterns.md 里“为什么 TypeScript 推断不出来”的四种原因逐一排查。

### 一个例子

操作者让 Agent 给一个设置页加“导入配置”功能，用户上传 JSON 文件。Agent 第一版写成：

```ts
const cfg = JSON.parse(text) as Settings;
applyTheme(cfg.theme);
```

带着这个 skill 审一遍：

- `JSON.parse` 的结果是外部数据，应该是 `unknown`（`unknown` 优先于 `any`）。
- `as Settings` 没有验证（不用 `as`）。
- 仓库已经在用 zod，`Settings` 应该从 schema 推导，不手写守卫（先用 schema）。
- 解析应该在文件读入的地方一次完成，之后内部代码信任类型（边界校验）。

改后：

```ts
const SettingsSchema = z.object({ theme: z.enum(["light", "dark"]), fontSize: z.number() });
type Settings = z.infer<typeof SettingsSchema>;

const result = SettingsSchema.safeParse(JSON.parse(text));
if (!result.success) return showImportError(result.error);
applySettings(result.data);
```

用 `safeParse` 是因为“用户上传了坏文件”是预期中的分支，不是异常。

### 值得学的地方

- **“最简单的完备类型”。** 不是什么都要加强。`T[]` 上的每个操作都是完备的（比如求和，空数组得 0），就保持 `T[]`。只有当宽松类型逼你写 `!`、`as` 或“不该发生”的 throw 时，才加强成 `NonEmpty<T>`。这条防止类型体操过度。
- **撒谎的守卫比 `as` 更糟。** 因为 bug 藏在一个名字说“安全”的函数后面。这个观察很准。
- **重构 `as` 时先问为什么推断不出来。** 缺判别字段、源类型太宽、边界没类型、真的表达不了，四种原因各有对应解法。比“把 `as` 换成守卫”更治本。

## 中文译文

### frontmatter

| 键 | 原文 | 译文 |
|---|---|---|
| `name` | `typescript-best-practices` | `typescript-best-practices` |
| `description` | TypeScript best practices. Use when reading or editing any .ts or .tsx file. | TypeScript 最佳实践。读或编辑任何 `.ts`、`.tsx` 文件时使用。 |
| `paths` | `["**/*.ts", "**/*.tsx"]` | 适用的文件路径：所有 `.ts` 和 `.tsx` 文件。 |
| `disable-model-invocation` | `true` | 模型不会自己加载它，只能被点名调用。 |

### TypeScript 最佳实践

先应用 **type-system-discipline** 原则 skill。

| 规则 | 摘要 |
|------|---------|
| 可辨识联合（Discriminated unions） | 用一个 `kind` 字面量判别字段为不同变体建模，让不可能的状态表示不出来。不要可选字段袋。 |
| 品牌类型（Branded types） | 用 `& { readonly __brand: "X" }` 给原始类型打品牌，让它们没法混用。在边界处验证一次。品牌只能来自一个真正做了验证的类型守卫（`input is AgentId`），绝不能来自 `as`。 |
| 构造式建模（Constructive modeling） | 把形状构造成非法值根本造不出来。非空用 `[T, ...T[]]`，偶数长度用 `[T, T][]`，区间用 `start` 加 `duration`。不是运行时守卫，也不是对精化类型的空想。 |
| 最简单的完备类型（Simplest total type） | 只要 `T[]` 上的每个操作都是完备的，就保持 `T[]`。只在宽松类型逼出 `!`、类型断言或“不该发生”的 throw 的地方，才加强成 `NonEmpty<T>`。 |
| `unknown` 优先于 `any` | 外部数据是 `unknown`。 |
| 先用 schema，再考虑守卫 | 在手写一个逐属性检查的类型守卫之前，先用仓库已有的运行时 schema 库，从 schema 推导类型，比如 `z.infer`。 |
| 不用 `as` 断言 | 每个 `as` 都是一次等着发生的运行时崩溃。只在验证之后断言。 |
| 收窄的优先级 | 判别字段 switch > `in` 运算符 > `typeof`/`instanceof` > 自定义类型守卫 > `as`。 |
| 类型守卫 | 必须真正验证它声称的东西。撒谎的守卫比 `as` 更糟，因为 bug 藏在一个声称安全的名字后面。命名为 `isX` 或 `hasX`。 |
| 穷尽检查（Exhaustiveness） | 在 default 分支里内联写 `const _exhaustive: never = x;`，这样新增变体时编译器会报错。 |
| 用 `satisfies` 代替 `as` | 验证值，同时不放宽字面量类型。 |
| 边界校验 | 在数据进入的地方解析，转成一个具名的领域类型。`Record<string, unknown>`（不管怎么拼写）止步于这次解析。内部信任类型。见 **boundary-discipline** 原则 skill。 |
| 从 schema 派生类型 | 在声明一个新 interface 之前，先用 `Pick`/`Omit`/`Parameters`/`ReturnType`/`Awaited`/`typeof`。 |
| 对象参数 | 传对象，不传位置参数，让参数顺序一目了然。热路径上不这么做（每帧渲染、分词器、解析器）。 |
| 真实的测试 | 能跑的就不要 mock。优先用框架真实的测试原语，并带上泄漏和 disposable 检查，在运行中的构建里验证 UI。只 mock 本地跑不起来的东西。 |
| 结构化遥测 | 优先用结构化的日志诊断，带足上下文，能凭一个 id 调试。发布的代码里不要有 `console.log`。 |

示例：`references/patterns.md`。

## reference：patterns.md

### 中文译文

#### TypeScript 模式

`SKILL.md` 里每条规则的代码示例。底层原则与语言无关。见 **type-system-discipline** 和 **boundary-discipline** 原则 skill。

##### 品牌类型

给原始类型打品牌，让它们没法混用。在边界处验证一次。下游代码信任这个类型。

```ts
type AgentId = string & { readonly __brand: "AgentId" };

function isAgentId(input: string): input is AgentId {
  return isUUID(input);
}

function parseAgentId(input: string): AgentId {
  if (!isAgentId(input)) throw new Error(`Invalid agent id: ${input}`);
  return input;
}

function focusAgent(id: AgentId): void {
  /* 输入是可信的 */
}
```

照着 `readonly __brand: 'X'` 的形状写。不要发明新的约定。

##### 可辨识联合

用一个字面量判别字段为变体建模。每个变体都有同名字段，每个变体的值都唯一，这样不可能的组合就表示不出来。

```ts
// 不要这样。布尔值加可选字段，允许矛盾的状态存在。
type DiffState = { loading: boolean; diff?: GitDiff; error?: string };

// 这样做。只有合法的状态存在。
type DiffState =
  | { kind: "loading" }
  | { kind: "ready"; diff: GitDiff }
  | { kind: "error"; error: string };
```

选一个判别字段名（`kind`、`type`、`tag`），坚持用它。

##### 构造式建模

用全都合法的部件构造类型，而不是用运行时检查去限制一个宽松的类型。

非空，用变长元组：

```ts
type NonEmpty<T> = [T, ...T[]];

// 不要这样：T[] 加一个长度检查，每个调用方都得重复
function pickWinner(entries: string[]): string {
  if (entries.length === 0) throw new Error("no entries");
  return entries[Math.floor(Math.random() * entries.length)];
}

// 这样做：这个类型的空值不可能存在
function pickWinner(entries: NonEmpty<string>): string {
  return entries[Math.floor(Math.random() * entries.length)];
}
```

拿到一个普通 `T[]` 的地方，用守卫收窄一次。之后这个事实就跟着类型走：

```ts
const isNonEmpty = <T>(arr: T[]): arr is NonEmpty<T> => arr.length > 0;
```

偶数长度，写成成对的形式：

```ts
type Pairs<T> = [T, T][];
```

时间区间，写成起点加时长：

```ts
// 不要这样：不变式靠一条注释维持
type TimeRange = { start: Date; end: Date }; // start <= end

// 这样做：负的区间写不出来；需要时再推导出 end
type TimeRange = { start: Date; durationMs: number };
```

`durationMs` 保持普通的 number。只有当一个裸数字可能被传到需要时长的地方时，才给它打品牌（按“品牌类型”一节），不要条件反射地打。选那种让坏状态造不出来的表示，再在上面暴露你需要的读法（`pairs.flat()`、一个 `rangeEnd()` 辅助函数）。

##### 最简单的完备类型

不要什么都加强。当 `T[]` 上的每个操作都是完备的，就保持 `T[]`：

```ts
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0); // [] 得 0，没问题
```

当宽松类型逼你在使用处撒谎时，才加强。迹象是 `!`、`arr[0] as T`，以及“不该发生”的 throw：

```ts
// 不要这样：把偏函数性偷偷塞过了编译器
function newestSession(sessions: Session[]): Session {
  return sessions.at(0)!;
}

// 这样做：加强输入；断言消失了
function newestSession(sessions: NonEmpty<Session>): Session {
  return sessions[0];
}
```

把返回值放宽成 `Session | undefined`，是另一种完备的签名。

##### `unknown` 优先于 `any`

外部数据永远是 `unknown`。使用前先收窄。

```ts
// 不要这样
function handle(input: any) {
  return input.foo.bar;
}

// 这样做
function handle(input: unknown) {
  if (typeof input === "object" && input !== null && "foo" in input) {
    // 已收窄；编译器会校验访问
  }
}
```

外部来源包括 RPC 载荷、`JSON.parse`、`postMessage`、IPC、文件内容、环境变量、数据库结果。

##### 先用 schema，再考虑手写守卫

在为外部数据写一个逐属性检查的类型守卫之前，先找仓库的运行时 schema 库和现有的 schema。让一个 schema 负责验证，从它推导 TypeScript 类型。不要同时维护一个 schema、一个重复的 interface 和一个守卫，它们会各自跑偏。

```ts
import { z } from "zod";

const UserSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["admin", "member"]),
});

type User = z.infer<typeof UserSchema>;

function parseUser(input: unknown): User {
  return UserSchema.parse(input);
}
```

失败是预期中的分支时，用 `safeParse`。仓库用别的 schema 库时，用它对应的类型推导工具。不要为了一个守卫引入新的 schema 依赖。这条规则偏向代码库已经信任的那套 schema 体系。

##### 不用 `as` 断言

每个 `as` 都是一个潜在的运行时崩溃。只在类型系统验证过之后才断言。

```ts
import { z } from "zod";

// 不要这样
const user = data as User;

// 不要这样
function isUser(data: unknown): data is User {
  return typeof data === "object" && data !== null && "id" in data;
}

// 这样做
const userSchema = z.object({ id: z.string(), name: z.string() });
type User = z.infer<typeof userSchema>;

function parseUser(data: unknown): User {
  return userSchema.parse(data);
}
```

当类型先定义时，给验证器标注它所证明的类型。这样，如果验证器证明的比类型少，编译器就会拒绝它。把下面对象里的 `name` 去掉，赋值就编译不过。

```ts
type User = { id: string; name: string };

const userSchema: z.ZodType<User> = z.object({ id: z.string(), name: z.string() });
```

从现有代码里重构掉一个 `as` 时，先找出 TypeScript 为什么推断不出来：

- 缺判别字段：加一个，改成可辨识联合。
- 源类型太宽（比如 `Record<string, unknown>`）：收窄它。
- 边界没有类型：用拥有这个形状的 schema 解析。只在没有 schema 的地方才新加一个。
- 真的表达不了：用品牌类型或 `satisfies`。

##### 收窄的优先级

从最好到最后手段：

1. **可辨识联合的 switch / if。** 编译器自动收窄。
2. **`in` 运算符。** `"key" in obj` 收窄到含有这个键的变体。
3. **`typeof` / `instanceof`。** 用于原始类型和类实例。
4. **自定义类型守卫。** 上面几种都不够时。
5. **`as` 断言。** 只在验证之后。

```ts
function area(s: Shape): number {
  if ("radius" in s) return Math.PI * s.radius ** 2; // 收窄为圆
  return s.width * s.height; // 收窄为矩形
}
```

##### 类型守卫

守卫必须真正验证它的声明。撒谎的守卫比 `as` 更糟。

```ts
function isCircle(s: Shape): s is Shape & { kind: "circle" } {
  return s.kind === "circle";
}
```

能用判别字段收窄时，优先用它。

##### 穷尽检查

在 default 分支里，把判别对象赋给一个 `never` 类型的局部变量。

```ts
// 有返回值的 switch
function area(s: Shape): number {
  switch (s.kind) {
    case "circle":
      return Math.PI * s.radius ** 2;
    case "rect":
      return s.width * s.height;
    default: {
      const _exhaustive: never = s;
      return _exhaustive;
    }
  }
}

// 无返回值的 switch
function handle(s: Shape): void {
  switch (s.kind) {
    case "circle":
      drawCircle(s);
      break;
    case "rect":
      drawRect(s);
      break;
    default: {
      const _exhaustive: never = s;
      void _exhaustive;
    }
  }
}
```

有返回值的 switch 用 return 的写法，语句式的 switch 用 void 的写法。

##### 用 `satisfies` 代替 `as`

`satisfies` 做验证，但不放宽字面量类型。

```ts
// 不要这样。放宽了，丢掉了字面量类型。
const config = { theme: "dark", cols: 3 } as Config;

// 这样做。既验证，又保留字面量类型。
const config = { theme: "dark", cols: 3 } satisfies Config;
// config.theme 是 "dark"（字面量），不是 string
```

##### 边界校验

在数据进入的地方验证一次。内部信任类型。见 **boundary-discipline** 原则 skill。

- **线上格式**（proto、JSON-RPC）：用 `ignoreUnknownFields` 解析，这样向前兼容的改动不会让旧客户端出错。
- **持久化的 JSON：** 带版本号的数据块，解析外面包一层 try/catch。
- **不要在调用链深处重复验证。**

##### 从 schema 派生类型

当 `.proto`、OpenAPI 规范、GraphQL schema 或数据库迁移已经定义了一个形状时，从生成的类型派生，不要复制一份。

```ts
// 不要这样。重复的形状，schema 一变就跑偏。
type CheckSummary = {
  totalCount: number;
  checks: { name: string; status: string }[];
};
function renderChecks(s: CheckSummary) {
  /* ... */
}

// 这样做。从生成的 schema 类型派生。
import type { ChecksMessage } from "<generated module>";
function renderChecks(s: Pick<ChecksMessage, "totalCount" | "checks">) {
  /* ... */
}
```

在写一个新 interface 之前，先用 `Pick`、`Omit`、`Parameters`、`ReturnType`、`Awaited`、`typeof`。

##### 对象参数

```ts
// 不要这样。两个参数换了位置，照样能编译。
openFile(uri, {
  startLineNumber: 10,
  startColumn: 1,
  endLineNumber: 10,
  endColumn: 1,
});

// 这样做。与顺序无关，自带说明。
openFile({
  uri,
  selection: {
    startLineNumber: 10,
    startColumn: 1,
    endLineNumber: 10,
    endColumn: 1,
  },
});
```

热路径上不这么做：每帧渲染、分词器、解析器，以及任何分配开销要紧的紧凑循环。

### 英文原文

::: details 展开英文原文（skills/typescript-best-practices/references/patterns.md）
<<< @/upstream/skills/typescript-best-practices/references/patterns.md{md}
:::

## 英文原文

::: details 展开英文原文（skills/typescript-best-practices/SKILL.md）
<<< @/upstream/skills/typescript-best-practices/SKILL.md{md}
:::
