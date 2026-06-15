# Lesson 00 — Monorepo 与工程基线

## 学习目标

- 理解为什么引擎课程使用 pnpm workspace + Turborepo。
- 认识 `apps/*` 与 `packages/*` 的依赖方向。
- 学会运行全仓库 build、typecheck、test、lint、format。

## 本课交付

- Engine module: 无引擎功能，只建立工程边界。
- Demo: `apps/demo-01-render-bootstrap` 作为后续 demo host 的第一个实例。
- Validation: `pnpm build`、`pnpm typecheck`、`pnpm test`、`pnpm lint`。

## 核心概念

`packages/*` 是可发布 npm 包，`apps/*` 是消费 public API 的应用。package 可以被 app 依赖，但 package 不能依赖 app。根目录脚本只调度工作区任务，不承载业务代码。

## 实现步骤

1. 创建 `pnpm-workspace.yaml`，声明 `apps/*` 与 `packages/*`。
2. 创建 `turbo.json`，定义 `build`、`dev`、`test`、`typecheck`、`lint` 任务。
3. 创建根 `package.json` 与 `tsconfig.base.json`，统一 TypeScript、ESLint、Prettier、Rollup、Vitest 工具链。
4. 让每个 package/app 自己声明脚本，根命令通过 Turbo 执行。

## Demo 验收

本课本身没有独立画面；验收方式是确认工作区命令能发现并运行后续 demo 与 package。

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

- 忘记把 app 或 package 加入 `pnpm-workspace.yaml`，导致 workspace dependency 无法解析。
- 根脚本直接写死某个包命令，后续扩展时不可维护。
- package 反向依赖 app，破坏发布边界。

## 延伸练习

新增一个空 package，并让 `pnpm -r typecheck` 能发现它。

## 本课提交

`chore(repo): setup monorepo baseline`
