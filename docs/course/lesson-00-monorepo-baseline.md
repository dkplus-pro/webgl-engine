# Lesson 00 — Monorepo 与工程基线

## 学习目标

完成 Phase 0 时，读者应该能解释并复现本仓库的工程基线：为什么使用 pnpm workspace + Turborepo、packages/apps 如何分层、Rollup package build 如何约束 public API，以及每个阶段如何同步 demo、测试和课程文档。

## 本课交付

- Engine module：无运行时引擎能力；只建立工程与发布约定。
- Demo：无功能 demo；确认后续 demo app 放在 `apps/demo-01-render-bootstrap`。
- Validation：workspace 脚本、包构建、类型检查、测试和 lint 命令可被根目录统一调度；若命令暂不可用，必须在阶段验收中记录原因。

## 涉及目录

```text
repo/
  apps/
    demo-01-render-bootstrap/       # Phase 1 浏览器 demo
  packages/
    render-webgl/                   # Phase 1 WebGL 渲染包
  docs/
    course/                         # 课程课时与验收记录
  pnpm-workspace.yaml
  turbo.json
  package.json
```

Phase 0 只关心工程边界，不引入 ECS、scene、asset、input、engine façade 等 Phase 2+ 能力。

## 核心概念

### Workspace 边界

- `apps/*` 是运行 demo 或游戏的宿主，可以依赖 packages。
- `packages/*` 是可发布 npm 包，不能依赖 `apps/*`。
- demo 必须通过 package public exports 使用能力，禁止 deep import `src/internal` 或 `dist/internal`。

### Package 发布形态

每个可发布 package 至少包含：

- `src/index.ts`：唯一 public root entry。
- `package.json`：`type: "module"`、受控 `exports`、`types`、构建脚本。
- Rollup 构建：ESM JavaScript、`.d.ts`、sourcemap。
- 单元测试：验证 public API，而不是测试私有实现细节。

### 根脚本

根目录脚本建议保持稳定语义：

```bash
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm dev --filter demo-01-render-bootstrap
```

如果某个脚本在 Phase 0 初期还没有可执行目标，脚本也应该存在并给出清晰输出，避免读者不知道下一步。

## 实现步骤

1. 创建根 `package.json`，声明 `private: true`、`packageManager` 和统一脚本。
2. 创建 `pnpm-workspace.yaml`，纳入 `apps/*` 与 `packages/*`。
3. 创建 `turbo.json`，定义 `build`、`typecheck`、`test`、`lint` pipeline 及输出缓存。
4. 为 `packages/render-webgl` 建立最小 library package 骨架，但不在 Phase 0 编写渲染能力。
5. 为 `apps/demo-01-render-bootstrap` 建立后续 demo 入口约定。
6. 在课程文档中记录如何新增 package、demo、lesson 和验证命令。

## Demo 验收

Phase 0 没有功能画面，但需要确认：

- workspace 能识别 `apps/*` 和 `packages/*`。
- demo app 计划路径与 `docs/project-plan.md`、`docs/architecture/engine-architecture.md` 一致。
- package 命名与公开 API 边界已经写入文档。

## 自动验证

阶段完成后记录以下命令结果：

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

若当前环境无法安装依赖或根脚本尚不存在，验收记录必须写明：缺失文件/命令、影响范围、下一步负责人。

## 常见错误

- 在 `packages/*` 里直接引入 Next.js、React 或 app 文件。
- 在 demo 中通过 `packages/render-webgl/src/...` deep import 绕过 public entry。
- 根脚本与 package 脚本语义不一致，导致课程命令不可复现。
- 过早创建 ECS、scene、asset 等 Phase 2+ 包，模糊 Phase 1 学习目标。

## 延伸练习

- 为 `docs/decisions/` 写一页轻量 ADR：为什么本项目选择 pnpm + Turborepo + Rollup。
- 给 package exports 增加一个 `./testing` 子入口草案，并说明什么时候允许暴露。

## 本课提交

建议提交：

```text
chore(repo): setup monorepo baseline
docs(course): add lesson 00 monorepo baseline
```
