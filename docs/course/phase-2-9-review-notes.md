# Phase 2–9 Review Notes

## Delivered vertical slice

- Phase 2: `@webgl-engine/math` plus `demo-02-transform-camera`.
- Phase 3: `@webgl-engine/core` plus `demo-03-ecs-moving-entities`.
- Phase 4: `@webgl-engine/scene` plus `demo-04-ecs-render-bridge`.
- Phase 5: `@webgl-engine/assets` plus `demo-05-materials-assets`.
- Phase 6: `@webgl-engine/input` and `@webgl-engine/engine` plus `demo-06-interactive-controller`.
- Phase 7: `@webgl-engine/devtools` plus `demo-07-debug-scene`.
- Phase 8: `demo-08-mini-game` deterministic mini arena slice.
- Phase 9: `demo-09-stress-and-regression`, package export checks, and workspace verification.

## Boundary checks

- Demos use root package exports only.
- Packages do not depend on apps, React, or Next.js.
- Scene extraction emits renderer-agnostic render packets.
- Renderer remains ECS-agnostic.

## Remaining hardening opportunities

- Replace source-level smoke scripts with browser automation when a browser runtime is available.
- Add package consumption dry-run from an external fixture before npm publishing.
- Expand WebGL renderer from triangle bootstrap to full mesh/material packet submission.
