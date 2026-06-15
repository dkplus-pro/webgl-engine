# @webgl-engine/render-webgl

Phase 1 WebGL renderer package for the JS 3D WebGL ECS engine course.

## Public API

Import only from the package root:

```ts
import {
  createWebGLRenderer,
  startTriangleRenderLoop,
} from "@webgl-engine/render-webgl";
```

The package currently provides:

- WebGL support detection and context creation.
- A minimal `WebGLRenderer` with resize, clear, draw, frame count, and dispose behavior.
- Shader compile/link helpers with readable errors.
- Array-buffer upload and a colored-triangle primitive.
- `createRenderBootstrap` for demos that need a safe RAF loop.

No React, Next.js, ECS, scene, or app code is imported by this package.
