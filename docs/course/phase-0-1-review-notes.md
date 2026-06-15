# Phase 0 + Phase 1 Review Notes

## Review scope

This note tracks the Task 3 review/documentation surface for the Phase 0 + Phase 1 implementation request:

- Phase 0: pnpm workspace + Turborepo monorepo baseline.
- Phase 1: `packages/render-webgl` as a publishable TypeScript/Rollup package.
- Demo: `apps/demo-01-render-bootstrap` using the package through public workspace dependency.
- Documentation: course material for Lesson 00 and Lesson 01.
- Guardrail: no Phase 2+ ECS, camera, asset, input, scene, or engine façade work.

## Current repository observation

At the time of this review pass, the worker branch contains docs only:

```text
docs/README.md
docs/project-plan.md
docs/architecture/engine-architecture.md
docs/course/lesson-roadmap.md
```

The following implementation artifacts were not present in this branch yet:

```text
package.json
pnpm-workspace.yaml
turbo.json
packages/render-webgl/
apps/demo-01-render-bootstrap/
```

Therefore this pass updates course documentation and records the review checklist, but it cannot truthfully mark code quality checks for package/app implementation as passed until those artifacts are integrated into the branch being reviewed.

## Boundary checks to run once code is present

### Workspace and package boundaries

- Root `package.json` exposes stable scripts: `build`, `dev`, `test`, `typecheck`, `lint`, `format`.
- `pnpm-workspace.yaml` includes only intended workspace globs, normally `apps/*` and `packages/*`.
- `turbo.json` orchestrates package/app tasks without hiding missing scripts.
- `packages/*` never depends on `apps/*`.
- `apps/demo-01-render-bootstrap` imports `@webgl-engine/render-webgl` from the package root only.
- `packages/render-webgl/package.json` has controlled `exports` and does not expose arbitrary internal files.

### `packages/render-webgl`

- Source is TypeScript and public API starts at `src/index.ts`.
- Build emits ESM and type declarations.
- Context creation reports WebGL support and readable initialization errors.
- Shader compile/link failures include driver logs.
- Buffer/draw primitive code can render the first triangle/quad without ECS abstractions.
- `dispose()` is safe to call during demo cleanup and is idempotent.
- The package does not import React, Next.js, app files, ECS, scene, assets, input, or engine façade code.

### `apps/demo-01-render-bootstrap`

- Page shows a canvas, WebGL support status, frame count, and error fallback.
- Unsupported WebGL path renders UI fallback instead of throwing an uncaught error.
- Route/component unmount cancels RAF/listeners and disposes renderer resources.
- Browser console is free of unexpected errors during load, resize, and remount.

## Verification commands

Run the following from the repo root after Phase 0/1 implementation is present:

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm --filter @webgl-engine/render-webgl test
pnpm --filter @webgl-engine/render-webgl typecheck
pnpm --filter @webgl-engine/render-webgl build
pnpm --filter demo-01-render-bootstrap typecheck
pnpm --filter demo-01-render-bootstrap lint
```

Manual/browser smoke should record:

1. Browser and OS used.
2. Demo URL.
3. Expected primitive visible in canvas.
4. WebGL support status displayed.
5. Frame counter behavior.
6. Console error status.
7. Resize/remount cleanup result.

## Current PASS/FAIL status

| Check | Status | Evidence |
| --- | --- | --- |
| Course docs for Lesson 00/01 exist | PASS | `lesson-00-monorepo-baseline.md`, `lesson-01-render-bootstrap.md` added. |
| Phase 0 workspace code review | FAIL / unavailable | No `package.json`, `pnpm-workspace.yaml`, or `turbo.json` in this branch. |
| Phase 1 render package review | FAIL / unavailable | No `packages/render-webgl` in this branch. |
| Demo review | FAIL / unavailable | No `apps/demo-01-render-bootstrap` in this branch. |
| Automated build/typecheck/test/lint | FAIL / unavailable | No root package manager manifest or scripts in this branch. |
| Browser smoke | FAIL / unavailable | No demo app in this branch. |

## Integration note

When implementation branches are merged, this review should be rerun against the merged tree. If the code review finds changed public API names or different script names, update Lesson 00 and Lesson 01 before marking Phase 0 + Phase 1 complete.
