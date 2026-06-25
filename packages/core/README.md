# @webgl-engine/core

Phase 3 ECS core package for the JS 3D WebGL ECS engine course.

## Public API

Import only from the package root:

```ts
import {
  createComponentType,
  createResourceType,
  createSchedule,
  createWorld,
} from "@webgl-engine/core";
```

The package provides:

- Deterministic entity creation and destruction.
- Component type registration plus add/get/remove/query operations.
- Resource type registration for singleton world state.
- Ordered systems through `Schedule`.

The package is framework-neutral: it does not import DOM, Canvas, WebGL, React, Next.js, or app code.
