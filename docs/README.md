# JS 3D WebGL ECS 游戏引擎课程

本仓库从零实现一个 JavaScript/TypeScript 3D 游戏引擎：底层使用 WebGL，架构逐步演进到 ECS（Entity Component System），工程采用 pnpm workspace + Turborepo monorepo。

当前已完成 Phase 0 + Phase 1 基线：

- 根目录 workspace、Turbo、TypeScript、ESLint、Vitest、Rollup 工具链。
- `packages/render-webgl` 可发布 package 形态，输出 ESM 与 `.d.ts`。
- `apps/demo-01-render-bootstrap` Next.js demo，通过 public package export 绘制第一帧三角形。
- `docs/course/lesson-00-monorepo-baseline.md` 与 `docs/course/lesson-01-render-bootstrap.md`。

## 常用命令

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm --filter demo-01-render-bootstrap dev
```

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

## 推荐阅读顺序

1. 先看 `project-plan.md` 了解阶段、demo 和验收规则。
2. 再看 `architecture/engine-architecture.md` 了解 monorepo、包职责和 API 边界。
3. 阅读 Lesson 00，理解 workspace 与验证命令。
4. 阅读 Lesson 01，运行第一个 WebGL demo。
5. 回到 `course/lesson-roadmap.md`，把后续模块映射到课程课时与提交节奏。
