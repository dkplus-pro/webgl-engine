# Lesson 08 — Mini Game：用 Public API 组装完整游戏切片

## 学习目标

- 用前面课程的渲染、ECS、scene、assets、input、devtools 能力完成一个小型游戏。
- 设计 start/play/win/lose/restart 等明确游戏状态。
- 证明 demo 不靠 internal shortcut，能作为引擎 public API 的综合验收。
- 给 deterministic gameplay 测试和一次核心交互 smoke 建立样例。

## 本课交付

- App: `apps/demo-08-mini-game` 或课程约定的 mini-game app。
- Engine usage: 只消费 `packages/engine` 及必要 package 的 root exports。
- Validation: game state deterministic 测试、核心交互 smoke、public-import boundary test、Next build、全仓库 typecheck/lint。

> 当前文档约束：游戏代码只能引用已实现 public API。若某个功能需要 deep import 才能完成，应停止并回到对应 package 补 public/experimental contract，而不是在本课文档中固化 internal 用法。

## Public API snapshot（合并前复核）

当前 engine mini-game lane 暴露的 root exports 包括：

- Types/interfaces: `MiniGameInput`、`MiniGameSnapshot`、`MiniGameController`。
- Factories: `createMiniGameController`、`createMiniGameEngine`。
- Mini-game input fields: `moveLeft`、`moveRight`、`restart`。
- Snapshot fields: `score`、`lives`、`status` (`playing | won | lost`) 和 `entities`。

Docs should present the mini-game as an engine public API integration smoke, not as a full gameplay framework.

## 核心概念

### Vertical slice

Mini game 不追求内容量，而追求从输入到规则、ECS 状态、渲染、资源、清理的闭环。它是课程前七课能否组合工作的证据。

### Game state

游戏状态应该可测试：start、playing、win、lose、restart 都是明确状态，不依赖“某个 React 变量刚好为 true”。

### Public API integration

这节课是 package 边界最终考。demo 不允许使用 `src/*` deep import 或复制 internal helper。

## 实现步骤

1. 定义一个小玩法，例如 arena movement、收集目标、躲避障碍。
2. 用 engine façade 创建 world、scene、loop、input 和 renderer。
3. 用 ECS 系统表达 player movement、collectible、obstacle 和 win/lose rules。
4. 写 deterministic tick 测试覆盖至少一条 win 或 lose 路径。
5. 创建 browser smoke，完成一次核心交互或验证游戏 loop 稳定运行。

## Demo 验收

运行：

```bash
pnpm --filter demo-08-mini-game dev
```

浏览器应能开始游戏、执行核心交互、进入 win/lose 状态并 restart。重新加载或 route remount 后不应出现重复 listener、重复 RAF 或旧 world 泄漏。

## 自动验证

```bash
pnpm --filter demo-08-mini-game test
pnpm --filter demo-08-mini-game build
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

## 常见错误

- 为了赶 demo 直接 deep import renderer/scene internal。
- 游戏状态散落在 React local state、ECS resource 和 module global 中，无法 deterministic test。
- restart 只重置 UI，不重置 world/entity/resource。
- smoke 只检查页面加载，不覆盖核心交互。

## 延伸练习

添加一个 replay seed，使同一输入序列在测试和浏览器中产生相同胜负结果。

## 本课提交

`feat(app): build mini game vertical slice`
