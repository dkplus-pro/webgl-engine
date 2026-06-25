# JS 3D WebGL ECS 游戏引擎课程

本仓库从零实现一个 JavaScript/TypeScript 3D 游戏引擎：底层使用 WebGL，架构逐步演进到 ECS（Entity Component System），工程采用 pnpm workspace + Turborepo monorepo。

当前课程已经从 Phase 0/1 基线扩展到 Phase 9 release-hardening vertical slice：

- `packages/render-webgl`：WebGL context、shader、buffer、triangle bootstrap。
- `packages/math`：Vec3、Quat、Mat4、Transform、Camera projection/view math。
- `packages/core`：ECS World、Entity、Component、Resource、Schedule。
- `packages/scene`：Transform/Camera/Mesh/Material 组件与 renderer-agnostic render packet。
- `packages/assets`：async asset cache、fallback、release/dispose lifecycle。
- `packages/input`：keyboard/pointer pressed/released/held state。
- `packages/engine`：clamped game loop、tick、dispose façade。
- `packages/devtools`：debug snapshot 与 overlay state helpers。
- `apps/demo-01-render-bootstrap` 到 `apps/demo-09-stress-and-regression`：每课一个 public-export-only demo。
- `docs/course/lesson-00-*.md` 到 `docs/course/lesson-09-*.md`：课程说明与验收路径。

## 常用命令

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm smoke:boundaries
pnpm --filter demo-09-stress-and-regression dev
```

每个 demo 都可以使用对应 `pnpm --filter demo-0N-* dev/test/build` 命令验收；文档和 demo 都不要引用未从 package root export 的内部 API。

## 目标

- `packages/` 放引擎相关代码，并且每个包都能以 npm package 形式发布。
- `packages/*` 使用 Rollup 打包，输出 ESM、类型声明与受控 `exports`。
- `apps/` 放 Next.js + React demo 和后续游戏成品。
- 每个阶段必须有一个 demo 跑通并验证。
- 每实现一个模块提交一次代码，并同步对应课程课时。
- `docs/` 作为课程主体：每个模块/每个 demo 都有可学习、可复现、可验证的课时。

## 文档入口

- [项目总方案](./project-plan.md)
- [架构与 package 边界](./architecture/engine-architecture.md)
- [课程课时路线图](./course/lesson-roadmap.md)
- [Lesson 00：Monorepo 与工程基线](./course/lesson-00-monorepo-baseline.md)
- [Lesson 01：WebGL 渲染启动](./course/lesson-01-render-bootstrap.md)
- [Lesson 02：Transform、Camera 与 Mesh 基础](./course/lesson-02-transform-camera.md)
- [Lesson 03：ECS Core 与系统调度](./course/lesson-03-ecs-core.md)
- [Lesson 04：ECS 驱动渲染桥接](./course/lesson-04-ecs-render-bridge.md)
- [Lesson 05：Material、Texture 与 Asset Loading](./course/lesson-05-materials-assets.md)
- [Lesson 06：Game Loop、Time 与 Input](./course/lesson-06-loop-input.md)
- [Lesson 07：Debug Tools 与 Scene Composition](./course/lesson-07-debug-scene.md)
- [Lesson 08：Mini Game Vertical Slice](./course/lesson-08-mini-game.md)
- [Lesson 09：Hardening、Performance 与 Release Candidate](./course/lesson-09-stress-and-regression.md)

## 推荐阅读顺序

1. 先看 `project-plan.md` 了解阶段、demo 和验收规则。
2. 再看 `architecture/engine-architecture.md` 了解 monorepo、包职责和 API 边界。
3. 按 Lesson 00 → Lesson 09 运行每个 demo 的 `test` 与 `build`。
4. 使用 `pnpm smoke:boundaries` 验证 demo 和 package 没有 deep import 破坏 public API fence。
