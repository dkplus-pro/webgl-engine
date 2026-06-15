# Lesson 01 — Canvas、WebGL context、shader、buffer、第一帧

## 学习目标

- 在浏览器 canvas 上创建 WebGL2-first context，并提供 WebGL1 fallback。
- 编译 shader、链接 program、上传 vertex buffer。
- 绘制第一个彩色三角形，并在 React demo unmount 时释放循环和 GPU 句柄。

## 本课交付

- Engine module: `packages/render-webgl`。
- Demo: `apps/demo-01-render-bootstrap`。
- Validation: package unit tests、demo boundary test、Next build、全仓库 typecheck/lint。

## 核心概念

`@webgl-engine/render-webgl` 只负责 WebGL 后端：context、shader、buffer、draw primitive、render loop cleanup。Next.js 只托管 canvas 和状态 UI，通过包根入口导入 public API，不 deep import internal。

## 实现步骤

1. `createRenderer` 从 canvas 获取 WebGL2/WebGL context，记录 context type 和 frame count。
2. `createShaderProgram` 分别编译 vertex/fragment shader，失败时抛出可读错误。
3. `createArrayBuffer` 上传顶点数据并返回可 dispose 的 buffer handle。
4. `createColoredTrianglePrimitive` 绑定 position/color attributes 并执行 `drawArrays`。
5. `createRenderBootstrap` 包装 RAF loop，逐帧 resize、clear、draw，并在 `dispose` 中取消 RAF。
6. Demo 页面显示 canvas、WebGL support、frame count 和 unsupported fallback。

## Demo 验收

运行：

```bash
pnpm --filter demo-01-render-bootstrap dev
```

浏览器应看到深色背景上的彩色三角形，状态区显示 WebGL support 与持续增长的 frame count。不支持 WebGL 时页面显示 fallback，不应崩溃。

## 自动验证

```bash
pnpm --filter @webgl-engine/render-webgl test
pnpm --filter demo-01-render-bootstrap test
pnpm --filter demo-01-render-bootstrap build
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

## 常见错误

- 在 demo 中导入 `@webgl-engine/render-webgl/src/...`，这会绕开 public API。
- 在 SSR 阶段访问 `window` 或 `canvas.getContext`，导致 Next build 失败。
- shader 编译失败只抛通用错误，无法定位 vertex/fragment 阶段。
- React unmount 时没有取消 RAF，route remount 后出现多条循环。

## 延伸练习

把 triangle 顶点数据改成四边形的两个三角形，并保持 package API 不泄漏内部实现文件。

## 本课提交

`feat(render-webgl): draw first primitive`
