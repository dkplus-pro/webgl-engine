# Lesson 00 — Monorepo baseline

## 学习目标

- 理解本课程为什么采用 pnpm workspace + Turborepo 管理多 package 与多 demo。
- 建立可重复运行的根命令：`build`、`dev`、`test`、`typecheck`、`lint`、`format`。
- 明确 package 必须通过 root export 发布，demo 只能消费 public API。

## 本课交付

- Engine module: 暂无功能模块，只建立工程基线。
- Demo: 暂无功能 demo；后续 demo 放在 `apps/demo-*`。
- Validation: workspace install、Turborepo 任务、TypeScript/测试/构建脚本。

## 核心概念

- `packages/*` 是可发布 npm 包，必须保持 framework-neutral。
- `apps/*` 是浏览器 demo 或游戏成品，可以依赖 packages，但 packages 不得依赖 apps。
- 根 `turbo.json` 只负责任务编排，不改变 package 的 public API。

## 实现步骤

1. 创建 `pnpm-workspace.yaml`，纳入 `apps/*` 与 `packages/*`。
2. 创建根 `package.json`，声明 package manager 与 workspace 脚本。
3. 创建 `turbo.json`，定义 `build`、`test`、`typecheck`、`lint`、`dev`。
4. 创建共享 `tsconfig.base.json`，统一严格 TypeScript 选项。
5. 为 package build 提供清理脚本和 `.gitignore`。

## Demo 验收

本课没有可视 demo。验收重点是后续 app/package 能被 workspace 命令发现。

## 自动验证

```bash
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run test
pnpm run lint
pnpm run build
```

## 常见错误

- 忘记在 `pnpm-workspace.yaml` 纳入 `apps/*`，导致 demo 无法使用 workspace package。
- package 通过相对路径引用 app 代码，破坏发布边界。
- 根脚本只在单个 package 中生效，缺少 Turborepo 编排。

## 延伸练习

- 为 workspace 决策补充轻量 ADR。
- 给 package publish dry-run 增加独立示例消费检查。

## 本课提交

建议提交：`chore(repo): setup monorepo baseline`
