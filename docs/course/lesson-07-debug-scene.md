# Lesson 07 — Devtools、Stats、Inspector 与可观察性

## 学习目标

- 给引擎建立调试视角：frame stats、entity count、system timing、bounds/wireframe toggles。
- 确保 devtools 是观察者，不隐式改变 ECS 世界状态。
- 学会把 debug overlay 与 production build 边界隔离。
- 为后续 mini game 和 release hardening 提供诊断信息。

## 本课交付

- Engine module: `packages/devtools`，并按需接入 `packages/engine`、`packages/scene`。
- Demo: `apps/demo-07-debug-scene`。
- Validation: debug snapshot 测试、overlay toggle smoke、production-disabled 行为测试、demo public-import 测试、Next build、全仓库 typecheck/lint。

> 当前文档约束：devtools hook、stats snapshot 和 overlay props 的具体名称必须以实际 public exports 为准。实现合并前，本课只描述调试能力和边界。

## Public API snapshot（合并前复核）

当前 devtools lane 暴露的 root exports 包括：

- Interfaces: `FrameStatsSnapshot`、`DebugOverlayState`、`DebugSceneCounts`、`DebugSnapshot`。
- Classes/factories: `FrameStatsTracker`、`DebugOverlayController`、`createFrameStatsTracker`、`createDebugOverlayController`。
- Helpers: `createDebugSnapshot`、`formatFrameStats`。
- Overlay state fields: `enabled`、`showBounds`、`showWireframe`。

Docs should describe devtools as pure snapshot/overlay state helpers; actual DOM overlay rendering belongs in demo/app code.

## 核心概念

### Observation, not mutation

Devtools 可以读取 frame stats、world snapshot 和 render stats，但不能因为打开 overlay 就改变 schedule 顺序、entity component 或 game state。

### Toggle boundary

调试能力必须可关闭。生产路径不应隐式创建 DOM overlay，也不应为了 stats 引入重依赖。

### Inspector data

Inspector 输出应该是可序列化 snapshot，方便测试、日志和 UI 展示，不直接暴露内部 mutable storage。

## 实现步骤

1. 创建 `packages/devtools`，定义 stats/snapshot/overlay hooks 的最小 public surface。
2. 在 engine/scene 中提供只读观察点，避免 devtools 反向控制核心状态。
3. 写测试证明 snapshot 不会 mutate ECS 状态。
4. 创建 `demo-07-debug-scene`，提供 overlay、bounds/wireframe 或 stats toggle。
5. 在 smoke 中切换 overlay 后确认渲染继续运行。

## Demo 验收

运行：

```bash
pnpm --filter demo-07-debug-scene dev
```

浏览器应展示可切换的调试 overlay 或 stats 面板。关闭 overlay 后画面继续渲染；打开 overlay 不应改变实体数量或 gameplay 状态。

## 自动验证

```bash
pnpm --filter @webgl-engine/devtools test
pnpm --filter @webgl-engine/engine test
pnpm --filter demo-07-debug-scene test
pnpm --filter demo-07-debug-scene build
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

## 常见错误

- overlay 每次 render 都注册新的 listener 或 RAF。
- devtools 直接修改 component 以实现 toggle，导致调试影响游戏逻辑。
- production build 中无法 tree-shake 或关闭 debug UI。
- stats 采样分配过多对象，反而影响性能判断。

## 延伸练习

记录每个 system 的耗时历史，并在 Lesson 09 stress demo 中复用同一 snapshot 格式。

## 本课提交

`feat(devtools): add debug overlay`
