# Lesson 00 — Monorepo Baseline

## 学习目标

- 理解本课程为什么使用 pnpm workspace + Turborepo 管理 packages 和 demos。
- 建立可发布 package、可运行 demo、自动验证命令和课程文档的统一节奏。
- 学会新增后续 package、demo 和 lesson 时必须遵守的边界。

## 本课交付

- Engine module: 无引擎功能；建立根目录工程基线。
- Demo: 无功能 demo；后续 demo 放在 `apps/*`。
- Validation: `pnpm build`、`pnpm typecheck`、`pnpm test`、`pnpm lint`、`pnpm format`。

## 核心概念

- `packages/*` 是可发布 npm 包，使用 `@webgl-engine/*` 命名。
- `apps/*` 是 Next.js/React demo 或游戏成品，只消费 package public API。
- Turborepo 负责任务编排；pnpm workspace 负责依赖链接。
- package 统一输出 ESM、sourcemap 和 `.d.ts`。

## 实现步骤

1. 创建 `pnpm-workspace.yaml`，纳入 `apps/*` 与 `packages/*`。
2. 创建根 `package.json`，定义 `build`、`dev`、`test`、`typecheck`、`lint`、`format`。
3. 创建 `turbo.json`，让 app 构建依赖 package 构建。
4. 创建共享 `tsconfig.base.json` 与 `eslint.config.mjs`。
5. 后续每个 package 都应有 root `src/index.ts`、`exports` 和 Rollup build。

## Demo 验收

本课没有视觉 demo。验收重点是 workspace 命令能运行，且后续 demo/package 有清晰放置位置。

## 自动验证

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm format
```

## 常见错误

- 混用 npm/yarn/pnpm 导致 lockfile 和 workspace 链接不一致。
- demo deep import `packages/*/src`，破坏发布包边界。
- package 引入 React/Next 或 `apps/*`，导致引擎层被应用框架污染。

## 延伸练习

- 新增一个空 package，确认它能被 Turborepo 构建。
- 阅读 `docs/architecture/engine-architecture.md` 的依赖方向图。

## 本课提交

建议提交：`chore(repo): setup monorepo baseline`
