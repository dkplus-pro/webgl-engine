# Phase 0 + Phase 1 Review Notes

## Review scope

This note tracks the integrated review surface for the Phase 0 + Phase 1 implementation request:

- Phase 0: pnpm workspace + Turborepo monorepo baseline.
- Phase 1: `packages/render-webgl` as a publishable TypeScript/Rollup package.
- Demo: `apps/demo-01-render-bootstrap` using the package through public workspace dependency.
- Documentation: course material for Lesson 00 and Lesson 01.
- Guardrail: no Phase 2+ ECS, camera, asset, input, scene, or engine façade work.

## Current repository observation

The integrated tree now contains the expected Phase 0 + Phase 1 artifacts:

```text
package.json
pnpm-workspace.yaml
turbo.json
packages/render-webgl/
apps/demo-01-render-bootstrap/
docs/course/lesson-00-monorepo-baseline.md
docs/course/lesson-01-render-bootstrap.md
```

A stale duplicate `apps/demo-01-render-bootstrap/src/app/` tree was removed during Task 2 verification because it referenced an older renderer API and caused demo typecheck failures. The canonical demo source is now `apps/demo-01-render-bootstrap/app/`.

## Boundary checks

### Workspace and package boundaries

- Root `package.json` exposes `build`, `dev`, `test`, `typecheck`, `lint`, `format`, and `format:write` scripts.
- `pnpm-workspace.yaml` includes `apps/*` and `packages/*`.
- `turbo.json` orchestrates package/app tasks and makes downstream checks depend on upstream package builds.
- `packages/render-webgl` does not depend on `apps/*`, React, Next.js, ECS, scene, assets, input, or engine façade code.
- `apps/demo-01-render-bootstrap` imports `@webgl-engine/render-webgl` from the package root only.
- `packages/render-webgl/package.json` exposes only the package root export.

### `packages/render-webgl`

- Source is TypeScript and public API starts at `src/index.ts`.
- Build emits ESM and type declarations through Rollup.
- Context creation reports WebGL support and readable initialization errors.
- Shader compile/link failures include driver logs.
- Buffer upload validates empty input before issuing GPU calls.
- Colored triangle primitive covers buffer upload, attribute setup, draw, and disposal.
- Bootstrap loop cancels RAF and disposes renderer/primitive resources idempotently.

### `apps/demo-01-render-bootstrap`

- Page shows a canvas, WebGL support status, frame count, package boundary status, and error fallback.
- Unsupported WebGL path renders UI fallback instead of throwing an uncaught error.
- Component cleanup calls the render bootstrap controller `dispose()` on unmount.
- Smoke tests assert public root import, visible status/frame/fallback UI, cleanup, and Phase 0/1 scope.

## Verification commands

Run from the repo root:

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm lint
pnpm --filter @webgl-engine/render-webgl test
pnpm --filter @webgl-engine/render-webgl typecheck
pnpm --filter @webgl-engine/render-webgl build
pnpm --filter demo-01-render-bootstrap test
pnpm --filter demo-01-render-bootstrap typecheck
pnpm --filter demo-01-render-bootstrap lint
pnpm --filter demo-01-render-bootstrap build
```

## Current PASS/FAIL status

| Check                              | Status | Evidence                                                                                                  |
| ---------------------------------- | ------ | --------------------------------------------------------------------------------------------------------- |
| Course docs for Lesson 00/01 exist | PASS   | `lesson-00-monorepo-baseline.md`, `lesson-01-render-bootstrap.md`.                                        |
| Phase 0 workspace baseline         | PASS   | `package.json`, `pnpm-workspace.yaml`, `turbo.json`, shared TS/ESLint config.                             |
| Phase 1 render package             | PASS   | `packages/render-webgl` TypeScript source, Rollup build, package root export, unit tests.                 |
| Demo implementation                | PASS   | `apps/demo-01-render-bootstrap/app` uses public root import and displays canvas/status/frame/fallback UI. |
| Automated package checks           | PASS   | `@webgl-engine/render-webgl` test/typecheck/lint/build.                                                   |
| Automated demo checks              | PASS   | demo smoke/typecheck/lint/build after removing stale duplicate `src/app`.                                 |
| Phase 2+ scope guard               | PASS   | No `core`, `math`, `scene`, `assets`, `input`, `engine`, `devtools`, or later demo directories.           |

## Remaining manual smoke recommendation

Automated checks validate source, package boundaries, build, typecheck, and static demo smoke. A future browser/manual smoke can additionally record browser/OS, demo URL, visible primitive, frame counter behavior, console status, and resize/remount cleanup.
