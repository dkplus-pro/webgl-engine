# Lesson 03 — ECS Core、World、Query 与系统调度

## 学习目标

- 理解 ECS 如何把对象状态拆成 entity、component 和 system。
- 实现可测试的 World、component storage、query membership、resource 与 schedule。
- 用固定 tick 证明同一输入会产生确定输出。
- 让 demo 通过 ECS 系统驱动多个实体运动，而不是在 React 组件里直接改渲染状态。

## 本课交付

- Engine module: `packages/core`。
- Demo: `apps/demo-03-ecs-moving-entities`。
- Validation: ECS 生命周期单元测试、schedule order 测试、demo public-import 测试、Next build、全仓库 typecheck/lint。

> 当前文档约束：本课只描述 ECS 边界和验收行为；具体 API 名称必须以 `packages/core` root export 的实际实现为准。实现合并前，不把任何未导出的构造器或 helper 写成稳定 reference。

## Public API snapshot（合并前复核）

当前 ECS core lane 暴露的 root exports 包括：

- Types: `Entity`、`ComponentType<T>`、`ResourceKey<T>`、`System`。
- Factories: `defineComponent`、`defineResource`、`createWorld`、`createSchedule`。
- Classes: `World`、`Schedule`。
- `World` behavior: `createEntity`、`destroyEntity`、`entityCount`、`hasEntity`、component add/remove/get/has、`query`、resource set/get、`clear`。
- `Schedule` behavior: `addSystem`、`run`、`listSystems`。

Docs should describe deterministic map-based MVP storage, not archetype storage, unless the implementation changes.

## 核心概念

### Entity

Entity 是轻量 id，不承载行为。销毁 entity 后，所有 query 和 system 都不应再观察到它。

### Component

Component 是数据。课程 MVP 可以使用 Map/Set 等简单结构，先保证语义清晰、测试充分，再延后 archetype 优化。

### Query

Query 负责声明“拥有这些 component 的实体集合”。它是 ECS 可用性的核心：添加、移除、销毁都必须更新 membership。

### System 与 Schedule

System 是状态变化函数，schedule 决定系统执行顺序。固定 tick 下，schedule 必须 deterministic。

## 实现步骤

1. 创建 `packages/core`，保持无 DOM、无 WebGL、无 React/Next 依赖。
2. 实现 entity create/destroy、component add/remove/get、resource、query 和 schedule 的最小 public surface。
3. 用单元测试覆盖 query membership、entity destroy cleanup、system order 和 fixed tick 行为。
4. 创建 `demo-03-ecs-moving-entities`，在 demo 层把 ECS 状态映射到可视化输出。
5. 确保 route remount 不重复注册系统或遗留 RAF/listener。

## Demo 验收

运行：

```bash
pnpm --filter demo-03-ecs-moving-entities dev
```

浏览器应看到多个实体按照 ECS 系统更新位置、旋转或颜色。重载或路由 remount 后实体数量和系统数量不应倍增。

## 自动验证

```bash
pnpm --filter @webgl-engine/core test
pnpm --filter demo-03-ecs-moving-entities test
pnpm --filter demo-03-ecs-moving-entities build
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

## 常见错误

- component remove 后 query 仍返回旧实体。
- system 执行顺序依赖对象枚举顺序，导致不同运行环境结果不同。
- demo 为了方便 deep import core 内部 storage。
- entity id 被复用但 generation/version 未处理，旧引用误操作新实体。

## 延伸练习

添加一个 deterministic replay 测试：给定固定 delta 序列，最终 world snapshot 必须稳定。

## 本课提交

`feat(core): implement ecs core`
