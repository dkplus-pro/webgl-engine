# JS 3D WebGL ECS 游戏引擎课程

本仓库从零实现一个 JavaScript/TypeScript 3D 游戏引擎：底层使用 WebGL，架构逐步演进到 ECS（Entity Component System），工程采用 pnpm workspace + Turborepo monorepo。

当前主线基线已完成 Phase 0 + Phase 1；Phase 2-9 由并行实现 lane 推进，课程文档必须在合并时与实际 package root exports 和 demo 名称同步：

- 根目录 workspace、Turbo、TypeScript、ESLint、Vitest、Rollup 工具链。
- `packages/render-webgl` 可发布 package 形态，输出 ESM 与 `.d.ts`。
- `apps/demo-01-render-bootstrap` Next.js demo，通过 public package export 绘制第一帧三角形。
- `docs/course/lesson-00-monorepo-baseline.md` 与 `docs/course/lesson-01-render-bootstrap.md` 已匹配当前实现。
- `docs/course/lesson-02-transform-camera.md` 到 `docs/course/lesson-09-hardening-release.md` 提供后续课时的实现验收文档；在对应 package/demo 合并后，必须按实际 public API 和验证命令复核。

## 常用命令

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm --filter demo-01-render-bootstrap dev
```

后续 demo 合并后，使用对应 `pnpm --filter demo-0N-* dev/test/build` 命令验收；不要在文档中引用尚未从 package root export 的内部 API。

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
- [Lesson 02：Math、Transform、Camera 与 3D 第一帧](./course/lesson-02-transform-camera.md)
- [Lesson 03：ECS Core、World、Query 与系统调度](./course/lesson-03-ecs-core.md)
- [Lesson 04：从 ECS 到 Render Packet 的边界设计](./course/lesson-04-ecs-render-bridge.md)
- [Lesson 05：Assets、Texture、Material 与资源生命周期](./course/lesson-05-materials-assets.md)
- [Lesson 06：Game Loop、时间步与输入状态](./course/lesson-06-loop-input.md)
- [Lesson 07：Devtools、Stats、Inspector 与可观察性](./course/lesson-07-debug-scene.md)
- [Lesson 08：Mini Game：用 Public API 组装完整游戏切片](./course/lesson-08-mini-game.md)
- [Lesson 09：Hardening、Performance 与 Release Candidate](./course/lesson-09-hardening-release.md)

## 推荐阅读顺序

1. 先看 `project-plan.md` 了解阶段、demo 和验收规则。
2. 再看 `architecture/engine-architecture.md` 了解 monorepo、包职责和 API 边界。
3. 阅读 Lesson 00，理解 workspace 与验证命令。
4. 阅读 Lesson 01，运行第一个 WebGL demo。
5. 回到 `course/lesson-roadmap.md`，把后续模块映射到课程课时与提交节奏。
6. 阅读 Lesson 02-09 时，先确认对应 package/demo 已合并；若还在实现中，把 lesson 当作验收清单，而不是稳定 API reference。
