# @webgl-engine/engine

Phase 4/8 public engine facade for the JS 3D WebGL ECS engine course.

The package composes public package roots only:

- `@webgl-engine/scene` for scene entities and render-packet extraction.
- `@webgl-engine/render-webgl` for optional WebGL submission when a canvas is provided.

Public entry points:

- `createEngine` — framework-neutral scene/tick/render facade.
- `createMiniGameController` — deterministic mini-game state machine for tests and demos.
- `createMiniGameEngine` — mini-game scene plus engine tick integration.

Apps should import from `@webgl-engine/engine` only. This package does not import React, Next.js, or app code.
