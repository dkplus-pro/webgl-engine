# Lesson 06 — Game Loop、Time 与 Input

## 学习目标

- 把 Phase 6 的引擎能力落到可发布 package、可运行 demo、自动验证和课程说明四类证据上。
- 保持 demo 只消费 `@webgl-engine/*` public root export，不使用 deep import。
- 保持 packages framework-neutral：不依赖 React、Next.js 或 apps。

## 本课交付

- Engine module: `packages/input + packages/engine`
- Demo: `apps/demo-06-interactive-controller`
- Validation: package unit tests、demo public-import test、demo smoke script，以及根目录 `pnpm test/typecheck/lint/build`。

## 当前 public API 对齐

`@webgl-engine/input` 当前 root exports 包括 `PointerState`、`InputState`、`KeyboardTarget`、`bindKeyboardInput` 与 `createInputState`。`InputState` 提供 `keyDown`、`keyUp`、`blur`、`setPointer`、`isHeld`、`wasPressed`、`wasReleased`、`pointer`、`heldKeys` 与 `nextFrame`。

`@webgl-engine/engine` 当前 root exports 包括 `TickInfo`、`EngineOptions`、`Engine` 与 `createEngine`；`Engine.tick` 会 clamp delta，并在 tick 后推进 input frame。

## 核心概念

timestep clamp、pressed/released/held、blur cleanup、engine tick

## 实现步骤

1. 先在 package 的 `src/index.ts` 定义最小 public API。
2. 用 Vitest 覆盖 deterministic 行为和失败路径。
3. 在 demo 中通过 workspace dependency 从 package root import。
4. 用 smoke script 检查页面源、边界和关键 UI 文案。
5. 将 lesson 与 roadmap 同步，确保读者能从代码回到课程。

## Demo 验收

运行：

```bash
pnpm --filter apps/demo-06-interactive-controller test
pnpm --filter apps/demo-06-interactive-controller build
```

页面应展示本课能力的核心状态卡片，并且没有 package deep import。

## 自动验证

本课随全仓验证一起运行：

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## 常见错误

- 在 app 中 deep import `@webgl-engine/<pkg>/src/...`。
- 让 package 依赖 DOM/React/Next.js，导致 Node 单元测试或发布包不可用。
- demo 只做视觉展示，没有 deterministic smoke 或 unit test。

## 延伸练习

- 将当前 demo 的静态状态替换为 browser runtime smoke。
- 增加性能 baseline 或更多失败路径测试。

## 本课提交

建议标签：`lesson-06-loop-input`。
