# Lesson 01 — WebGL Render Bootstrap

## 学习目标

- 从 canvas 获取 WebGL2/WebGL context，并在不支持时给出可读 fallback。
- 编译 shader、链接 program、上传 vertex buffer，并绘制第一个彩色三角形。
- 在 Next.js demo 中只通过 package root public API 使用 renderer。
- 在组件 unmount 时停止 RAF 并释放 WebGL 资源。

## 本课交付

- Engine module: `packages/render-webgl`。
- Demo: `apps/demo-01-render-bootstrap`。
- Validation: renderer 单元测试、demo smoke、workspace build/typecheck/lint。

## 核心概念

- WebGL context 可能创建失败，错误必须展示给用户而不是让页面崩溃。
- shader compile 和 program link 是最早需要可读错误信息的 GPU 管线步骤。
- vertex buffer 保存交给 GPU 的顶点数据；attribute layout 告诉 shader 如何读取数据。
- React/Next 只负责 canvas 生命周期，renderer package 不依赖 React/Next。

## 实现步骤

1. `createWebGLRenderer({ canvas })` 优先尝试 WebGL2，再降级 WebGL1。
2. `createProgram` 编译 vertex/fragment shader，并在失败时抛出包含 compiler/linker log 的错误。
3. `createVertexBuffer` 上传 `Float32Array` 顶点数据。
4. `drawTriangle` resize canvas、clear 背景、绑定 shader/buffer，并调用 `drawArrays`。
5. demo 使用 `startTriangleRenderLoop`，展示 support、context version、frame count、draw calls 和错误 fallback。
6. demo cleanup 调用 loop `dispose()`，取消 RAF 并释放 renderer 资源。

## Demo 验收

打开 demo 后应该看到：

- 深色页面中的响应式 canvas。
- 彩色三角形持续绘制。
- status 为 `running`，context 为 `webgl2` 或 `webgl1`。
- frame count 持续增长。
- WebGL 不可用时显示错误 fallback，不崩溃。

## 自动验证

```bash
pnpm --filter @webgl-engine/render-webgl test
pnpm --filter demo-01-render-bootstrap test
pnpm build
pnpm typecheck
pnpm lint
```

## 常见错误

- shader 源码错误只显示 `false`，没有 compiler log。
- resize 时只改 CSS 尺寸，没有同步 canvas drawing buffer。
- RAF 没有在 unmount 取消，导致切换路由后继续渲染。
- demo deep import `@webgl-engine/render-webgl/src/*`。

## 延伸练习

- 修改 clear color，观察每帧背景变化。
- 将三角形顶点改为四边形的两个三角形，并调整 `vertexCount`。

## 本课提交

建议提交：`feat(render-webgl): draw first primitive`
