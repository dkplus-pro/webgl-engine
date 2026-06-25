# 架构与 Package 边界方案

## 1. Monorepo 目标结构

后续实现阶段推荐结构：

```text
repo/
  apps/
    demo-01-render-bootstrap/
    demo-02-transform-camera/
    demo-03-ecs-moving-entities/
    demo-04-ecs-render-bridge/
    demo-05-materials-assets/
    demo-06-interactive-controller/
    demo-07-debug-scene/
    demo-08-mini-game/
    demo-09-stress-and-regression/
  packages/
    core/
    math/
    render-webgl/
    scene/
    assets/
    input/
    engine/
    devtools/
  docs/
    architecture/
    course/
    decisions/
    reference/
```

命名建议：发布包使用统一 scope，例如 `@webgl-engine/core`、`@webgl-engine/render-webgl`。如果未来有真实 npm scope，再整体替换。

## 2. 依赖方向

允许：

```text
apps/* -> packages/engine -> packages/{core,math,render-webgl,scene,assets,input,devtools}
packages/scene -> packages/{core,math,assets}
packages/render-webgl -> packages/{math}
packages/assets -> packages/{core?}
packages/input -> packages/{core?}
packages/core -> packages/math?（尽量少依赖）
packages/math -> no internal deps
```

禁止：

- `packages/*` 依赖 `apps/*`。
- `core` 依赖 DOM、Canvas、WebGL、React、Next.js。
- `render-webgl` 依赖 React、Next.js 或 `engine`。
- `scene` 直接调用 WebGL API。
- demo 通过 deep import 使用 package internal 文件。

## 3. Package 职责

### `@webgl-engine/core`

ECS 最小内核：

- `World`
- `Entity`
- `ComponentType`
- `Query`
- `System`
- `Schedule`
- `Resource`
- `EventQueue`

要求：可在无浏览器环境中测试；不出现 WebGL/DOM/React/Next.js。

### `@webgl-engine/math`

基础数学类型：

- `Vec2`
- `Vec3`
- `Mat4`
- `Quat`
- `Color`
- `AABB`

要求：独立、低分配、API 稳定。若未来使用第三方 math 库，不能让第三方类型泄漏为 public API。

### `@webgl-engine/render-webgl`

WebGL 后端：

- context/capability 管理
- shader/program
- buffer/texture/framebuffer
- pipeline/render state
- draw command submit
- resize/context loss/restore
- render stats

要求：只消费 render packet/draw command，不查询 ECS，不知道 React/Next.js。

### `@webgl-engine/scene`

ECS 上的 3D 场景语义层：

- `Transform`
- `Camera`
- `Mesh`
- `Material`
- `Light`
- `Name`
- `Parent/Children`
- transform propagation system
- render extraction system

要求：输出 render packet，不直接调用 WebGL。

### `@webgl-engine/assets`

资源加载与生命周期：

- `AssetServer`
- `AssetHandle<T>`
- loader contracts
- loading/ready/error/released states
- cache/release/dispose

要求：GPU 资源创建通过 renderer/device adapter，不散落在 loader 内部。

### `@webgl-engine/input`

输入抽象：

- keyboard
- pointer/mouse
- gamepad（后期）
- `InputState`
- pressed/released/held/axis diff

要求：DOM listener 只在 adapter 层，测试可用 synthetic source。

### `@webgl-engine/engine`

用户入口 façade：

- `createEngine(options)`
- `Engine.start()`
- `Engine.stop()`
- `Engine.tick(delta)`
- `Engine.dispose()`
- world/assets/renderer/input/scene 组合入口
- plugin/module registration

要求：保持小而稳定的 public surface，不把内部模块全部无限制 re-export。

### `@webgl-engine/devtools`

后期调试能力：

- render stats overlay
- ECS inspector hooks
- system timing
- bounds/wireframe toggles

要求：可禁用，不影响生产构建，不隐式改变 ECS 状态。

## 4. Rollup 打包与 npm 发布方案

每个 `packages/*` 后续都应具备：

- `src/index.ts` 作为 public entry。
- `package.json` 中设置 `type: "module"`。
- `exports` 只暴露 `.`、必要的 `./testing` 和文档确认的 public 子入口。
- Rollup 输出：
  - `dist/index.js` ESM
  - `dist/index.d.ts` 类型声明
  - sourcemap
- external 策略：peer/runtime dependencies 不被错误打包进核心包。
- 发布前 dry-run：包可以被 demo 和一个最小 external example 消费。

不建议早期暴露 `./internal/*`。如果跨包确实需要共享内部能力，应提升为明确 public/experimental API 或拆出新 package。

## 5. Engine 分层

```text
Next.js demo / game app
  ↓ public API only
@webgl-engine/engine
  ↓ compose
scene + assets + input + render-webgl
  ↓ schedule/query/resource
core ECS + math
  ↓ render packets / draw commands
render-webgl device/pipeline
  ↓
Canvas WebGL context
```

关键边界：

- `preUpdate -> update -> postUpdate -> extractRender -> render`。
- `extractRender` 是 scene 与 renderer 的主要桥。
- React/Next.js 只负责 canvas mount/unmount 与 demo UI。
- Engine 接收 canvas/context provider，不接收 React component。

## 6. API 稳定性分级

- `public`：文档化，demo 使用，破坏需要 ADR/changeset。
- `experimental`：允许 demo 验证，但命名或文档必须标注不稳定。
- `internal`：不从 package root export，禁止 demo/cross-package deep import。


## 7. Docs/API 同步协议

课程文档必须跟随实际 public surface：

- Lesson 00-09 已有对应 demo/course 文件，文档必须随 package root exports 与 demo package 名称更新。
- Lesson 02-09 的 API 说明以 `packages/*/src/index.ts` root exports 为准；不得把未导出的函数、类或类型写成稳定 API。
- 每个 lesson 更新前必须检查：package root `exports`、demo 是否只用 public imports、验证命令是否真实存在、README/roadmap 链接是否可达.
- 如果 demo 需要 internal helper 才能跑通，应回到 package 设计补 public/experimental contract，而不是让文档鼓励 deep import。
- 文档中的 `public`、`experimental`、`internal` 必须与 package export 策略一致。

## 8. 初始 ADR 清单

后续实现前建议在 `docs/decisions/` 写轻量 ADR：

1. Workspace/package manager/Turborepo 决策。
2. Rollup package build 约定。
3. ECS 存储模型：simple sparse set / map-based MVP / archetype 延后。
4. WebGL2-first 与 capability layer。
5. Math 类型策略。
6. Render packet / draw command 边界。
7. Demo app 组织方式：多 app vs 单 playground 多 route。
8. 测试策略：unit、integration、browser smoke、manual visual。

## 9. 架构验收清单

- [ ] `core` 不包含 DOM/WebGL/React/Next.js。
- [ ] `render-webgl` 不反向依赖 ECS World，不依赖 app。
- [ ] demo 只走 public exports。
- [ ] `engine` 支持 `tick(delta)` 和 `start()`。
- [ ] 每个 package 有 root export 和 README/API 页面。
- [ ] Context loss、dispose、asset error 有明确路径。
- [ ] Next.js route unmount 后没有 RAF/listener/resource 泄漏。


## 8. Current implementation snapshot

The course implementation now includes the planned package graph through Phase 9:

- `math` remains dependency-free and owns transform/camera primitives.
- `core` remains DOM/WebGL-free and owns ECS storage plus schedules.
- `scene` depends only on `core` and `math`; it extracts render packets but never calls WebGL.
- `assets`, `input`, `engine`, and `devtools` expose small root APIs with tests and no app dependency.
- `apps/demo-*` consume packages through public root exports only; `scripts/check-public-imports.mjs` enforces this boundary across the repo.

Current browser smoke is still source/build oriented rather than Playwright-driven. Phase 9 records this as a hardening target while keeping automated `test`, `typecheck`, `lint`, `build`, and public-import gates green.
