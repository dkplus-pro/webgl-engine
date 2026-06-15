# Lesson 01 — WebGL 渲染启动

## 学习目标

完成 Phase 1 时，读者应该能从一个 canvas 创建 WebGL context，编译 shader，上传 vertex buffer，并通过 `@webgl-engine/render-webgl` 的 public API 在 Next.js demo 中绘制第一帧，同时能处理不支持 WebGL 或 shader 编译失败的 fallback。

## 本课交付

- Engine module：`packages/render-webgl`。
- Demo：`apps/demo-01-render-bootstrap`。
- Validation：包单元测试、类型检查、lint、build，以及浏览器 demo smoke。

## 涉及 packages/apps

```text
packages/render-webgl/
  src/index.ts              # public API，只导出 Phase 1 所需能力
  src/context.ts            # canvas/context/capability bootstrap
  src/shader.ts             # shader compile + program link
  src/buffer.ts             # vertex buffer 上传与释放
  src/renderer.ts           # clear/draw primitive/render stats
  test/                     # public API 单元测试

apps/demo-01-render-bootstrap/
  app/page.tsx              # React client UI 和状态展示
  components/               # canvas mount/unmount 组件（如有）
```

> 具体文件名可以按实现微调，但 public entry 必须保持在 `packages/render-webgl/src/index.ts`，demo 只能从 package root import。

## Public API 建议

Phase 1 API 保持小而可教学：

```ts
import {
  createWebGLRenderer,
  isWebGLSupported,
  type WebGLRenderer,
} from '@webgl-engine/render-webgl';
```

最小能力：

- `isWebGLSupported(): boolean` 或等价 capability check。
- `createWebGLRenderer(canvas, options?)`：返回 renderer 或可读错误。
- `renderer.clear(color)`：清屏。
- `renderer.createProgram(...)` / 内部封装：shader 编译失败返回可读日志。
- `renderer.drawPrimitive(...)`：绘制三角形或四边形。
- `renderer.dispose()`：释放 buffer/program，并停止后续绘制。

不应在 Phase 1 暴露 ECS、camera、mesh、material、asset loader 或 game loop façade。

## 核心概念

### WebGL context 与 capability

- 优先尝试 WebGL2；如果实现选择 WebGL1 fallback，必须在 capability 中显式记录。
- context 创建失败时，demo 显示 fallback 文案，不抛出未捕获异常。
- renderer 初始化失败要返回可读错误，便于课程解释。

### Shader 与 program

- shader compile error 应包含 shader type 和 driver info log。
- program link error 应包含 link log。
- 单元测试可使用 fake WebGL context 验证错误路径，不要求 Node 环境真实创建 GPU context。

### Buffer 与 draw primitive

- 第一课只需要顶点位置/颜色和一个 draw call。
- 课程应解释 normalized device coordinates、attribute layout、buffer upload、draw mode。
- 避免过早引入 VAO/UBO/material abstraction，除非以 internal helper 形式隐藏。

### React/Next.js 生命周期

- React 组件负责 canvas ref、resize、错误状态和 frame count UI。
- renderer 不依赖 React/Next.js。
- unmount 时必须取消 RAF、移除 listener、调用 `renderer.dispose()`。

## 实现步骤

1. 在 `packages/render-webgl` 创建 TypeScript package manifest、Rollup config 和 public entry。
2. 实现 context bootstrap：支持状态、capability、可读错误。
3. 实现 shader/program helper：compile/link 成功路径和失败日志。
4. 实现 buffer/draw primitive：上传固定三角形/四边形顶点并绘制。
5. 编写 package 单元测试，覆盖 support check、shader error、dispose/idempotency。
6. 在 `apps/demo-01-render-bootstrap` 创建 Next.js + React 页面。
7. demo 使用 workspace dependency 从 package root import，不 deep import internal。
8. 页面展示 canvas、WebGL support、frame count、错误 fallback。
9. 运行并记录 build/typecheck/test/lint/browser smoke。

## Demo 验收

浏览器打开 demo 后应该看到：

- 一个响应式 canvas。
- 页面显示 WebGL support 状态。
- frame count 持续递增或明确显示静态第一帧模式。
- canvas 中有清屏背景和一个彩色 primitive。
- 不支持 WebGL 或初始化失败时，页面显示错误 fallback，不崩溃。

手动 smoke：

1. 启动 demo。
2. 打开浏览器控制台，确认没有未处理 error。
3. 调整窗口大小，确认 canvas 尺寸和绘制状态稳定。
4. 切换路由或刷新，确认没有重复 RAF/listener 导致 frame count 异常。

## 自动验证

推荐命令：

```bash
pnpm --filter @webgl-engine/render-webgl test
pnpm --filter @webgl-engine/render-webgl typecheck
pnpm --filter @webgl-engine/render-webgl build
pnpm --filter demo-01-render-bootstrap typecheck
pnpm --filter demo-01-render-bootstrap lint
pnpm build
pnpm test
pnpm lint
```

如果 browser smoke 尚未自动化，阶段验收中至少记录手动 smoke 步骤、环境和结果。

## 常见错误

- 在 package 中引用 `window` 或 `document` 的顶层副作用，导致 SSR/import 失败。
- shader compile/link 失败只抛 `Error("failed")`，没有 driver log。
- demo 从 `@webgl-engine/render-webgl/src/...` import 内部文件。
- unmount 后 RAF 继续运行，刷新/热更新后重复绘制。
- renderer dispose 不是幂等的，二次调用抛错。
- 将 camera、ECS、mesh/material 系统提前塞进 Phase 1。

## 延伸练习

- 将 shader source 展示在 demo UI 中，并在错误时高亮失败阶段。
- 增加一个 fake WebGL context 测试，验证 compile failure 的错误文本包含 shader 类型。
- 记录一次不同浏览器下的 capability 输出。

## 本课提交

建议提交：

```text
feat(render-webgl): draw first primitive
docs(course): add lesson 01 render bootstrap
```
