# Lesson 04 — 从 ECS 到 Render Packet 的边界设计

## 学习目标

- 把 ECS 场景状态转换成 renderer 可消费的 render packet / draw command。
- 让 `scene` 表达 Transform、Camera、Mesh、Material 等语义，但不直接调用 WebGL。
- 让 `render-webgl` 只消费渲染数据，不查询 ECS World。
- 通过 `engine` façade 串联 world、scene extraction、renderer 和 lifecycle cleanup。

## 本课交付

- Engine modules: `packages/scene`、`packages/engine`，并与 `packages/core`、`packages/math`、`packages/render-webgl` 对齐 public contracts。
- Demo: `apps/demo-04-ecs-render-bridge`。
- Validation: scene extraction 测试、engine lifecycle 测试、demo public-import 测试、Next build、全仓库 typecheck/lint。

> 当前文档约束：render packet 字段、component 名称和 engine façade 名称必须以对应 package root exports 为准。未合并实现前，本课以边界和验收为准，不发布伪 API reference。

## Public API snapshot（合并前复核）

当前 scene/engine lane 的 public surface 是 2D render-packet MVP，而不是完整 3D ECS extraction：

- `@webgl-engine/scene` exports: `SceneEntityId`、`Vec2Like`、`ColorLike`、`Transform2DComponent`、`Sprite2DComponent`、`Camera2DComponent`、`SceneEntity`、`RenderPacket2D`、`RenderExtractionOptions`、`SceneWorld`、`createSceneWorld`、`createSpriteEntity`、`extractRenderPackets`。
- `@webgl-engine/engine` re-exports scene helpers and adds `EngineFrame`、`EngineOptions`、`Engine`、`createEngine`。
- Engine lifecycle methods include `upsertEntity`、`removeEntity`、`setEntities`、`tick`、`start`、`stop`、`dispose`。

因此，本课合并前应把“ECS render bridge”讲成当前 MVP 的 scene-to-render-packet boundary；若后续切回 `packages/core` ECS component extraction，必须同步修改本课。

## 核心概念

### Render extraction

Render extraction 是 ECS 与 renderer 的防腐层。它读取 scene/ECS 数据，输出 renderer 所需的纯数据包，让 renderer 不知道 entity、query 或 schedule。

### Package 边界

- `scene` 可以依赖 `core` 和 `math`。
- `scene` 不调用 `WebGLRenderingContext`。
- `render-webgl` 不依赖 `core`。
- demo 只使用 package root exports。

### Engine lifecycle

Engine 组合 world、schedule、scene extraction、renderer 和 loop。`dispose` 必须清理 renderer、loop、world resource 和 browser listener。

## 实现步骤

1. 创建 `packages/scene`，定义场景组件和 extraction 输出。
2. 创建 `packages/engine`，提供小而稳定的组合入口。
3. 给 extraction 写测试：有 Transform/Mesh/Material 的实体会输出 draw data；销毁实体不会输出。
4. 给 engine lifecycle 写测试：start/tick/stop/dispose 不重复 loop，不泄漏 renderer。
5. 创建 `demo-04-ecs-render-bridge`，用 public API 创建实体并渲染。

## Demo 验收

运行：

```bash
pnpm --filter demo-04-ecs-render-bridge dev
```

浏览器应展示由 ECS component 驱动的 3D 对象。demo 代码中不应出现 `@webgl-engine/*/src` deep import，也不应手写绕过 ECS 的 renderer internal draw call。

## 自动验证

```bash
pnpm --filter @webgl-engine/scene test
pnpm --filter @webgl-engine/engine test
pnpm --filter demo-04-ecs-render-bridge test
pnpm --filter demo-04-ecs-render-bridge build
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

## 常见错误

- scene 直接持有 WebGL buffer 或 texture，破坏 renderer 后端替换能力。
- render packet 混入 entity id，renderer 被迫理解 ECS。
- engine re-export 所有内部模块，导致 public surface 过宽。
- dispose 只停 RAF，不释放 renderer/input/assets。

## 延伸练习

添加一个 debug-only render packet dump，用于 Lesson 07 inspector，但不要让生产 renderer 依赖 debugtools。

## 本课提交

`feat(scene): render ecs entities`
