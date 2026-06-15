# JS 3D WebGL ECS 游戏引擎课程计划

本仓库计划从零实现一个 JavaScript/TypeScript 3D 游戏引擎：底层使用 WebGL，架构采用 ECS（Entity Component System），工程采用 Turborepo monorepo。

> Phase 0 + Phase 1 已开始实现：仓库包含 monorepo 基线、`@webgl-engine/render-webgl` 与第一个 Next.js demo。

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
- [Lesson 00 — Monorepo baseline](./course/lesson-00-repo-baseline.md)
- [Lesson 01 — WebGL render bootstrap](./course/lesson-01-render-bootstrap.md)

## 推荐阅读顺序

1. 先看 `project-plan.md` 了解阶段、demo 和验收规则。
2. 再看 `architecture/engine-architecture.md` 了解 monorepo、包职责和 API 边界。
3. 再看 `course/lesson-roadmap.md`，把每个实现模块映射到课程课时与提交节奏。
4. 最后按 `lesson-00-repo-baseline.md` 与 `lesson-01-render-bootstrap.md` 复现 Phase 0/1。
