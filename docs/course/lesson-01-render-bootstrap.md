# Lesson 01 — WebGL render bootstrap

## 学习目标

- 在 canvas 上创建 WebGL2-first、WebGL1 fallback 的 rendering context。
- 编译 shader、链接 program，并将错误日志转成可读异常。
- 上传 vertex buffer 并绘制第一帧彩色三角形。
- 在 Next.js demo 中展示 WebGL 支持状态、frame count 和 fallback error。

## 本课交付

- Engine module: `packages/render-webgl`。
- Demo: `apps/demo-01-render-bootstrap`。
- Validation: renderer 单元测试、package Rollup build、demo build/typecheck。

## 核心概念

- `createWebGLContext` 负责 capability/bootstrap，不依赖 React 或 Next.js。
- `createProgram` 封装 shader compile/link，并保留浏览器返回的错误日志。
- `WebGLRenderer` 管理 clear、resize、buffer、draw 和 dispose。
- Demo 使用 `@webgl-engine/render-webgl` package root，禁止 deep import `src/*`。

## 实现步骤

1. 在 `packages/render-webgl/src/index.ts` 暴露 public API。
2. 使用 TypeScript 输出临时 ESM 和 `.d.ts`，再用 Rollup 产出 `dist/index.js` 与 `dist/index.d.ts`。
3. 为 context fallback、shader/program error、buffer upload 增加 Vitest 单元测试。
4. 创建 Next.js client component，在 mount 时创建 renderer 并启动 RAF。
5. 在 unmount 时取消 RAF 并调用 `renderer.dispose()`。
6. 页面展示 support、frame count、draw calls 和错误 fallback。

## Demo 验收

打开 `apps/demo-01-render-bootstrap` 后应看到：

- 响应式 canvas 中绘制彩色三角形。
- “WebGL support” 显示 `webgl2` 或 `webgl`。
- “Frame count” 持续增长。
- WebGL 不可用时页面显示 fallback，不崩溃。

## 自动验证

```bash
pnpm --filter @webgl-engine/render-webgl test
pnpm --filter @webgl-engine/render-webgl typecheck
pnpm --filter @webgl-engine/render-webgl build
pnpm --filter demo-01-render-bootstrap typecheck
pnpm --filter demo-01-render-bootstrap build
```

## 常见错误

- 在 server component 中直接访问 `document` 或 canvas。
- shader/link 失败只抛出泛化错误，丢失浏览器日志。
- `render-webgl` 引入 React/Next.js，污染 package 边界。
- unmount 时忘记取消 RAF，导致 demo route remount 后重复渲染。

## 延伸练习

- 增加 context lost/restored 事件 smoke test。
- 增加 Playwright browser smoke，断言无 console error 且 frame count 增长。

## 本课提交

建议提交：`feat(render-webgl): draw first primitive`
