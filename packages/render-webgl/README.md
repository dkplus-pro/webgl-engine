# @webgl-engine/render-webgl

Phase 1 WebGL renderer package for the learning engine. It exposes only the package root and keeps React, Next.js, ECS, and app code outside the renderer boundary.

```ts
import { createWebGLRenderer, startTriangleRenderLoop } from "@webgl-engine/render-webgl";
```

Build output is ESM plus TypeScript declarations in `dist/`.
