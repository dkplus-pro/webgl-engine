# Worker 2 Planning Report — JS 3D WebGL ECS Engine Phases, Next.js Demos, Verification

**Worker:** worker-2  
**Role:** planner  
**Task focus:** 阶段拆分、每阶段 Next.js demo 与验证标准  
**Mode:** 严格规划模式；不写实现代码、不改项目源码、不创建脚手架。  
**Repository evidence:** current worker worktree contains only `AGENTS.md`; no `package.json`, no test runner config, no source tree. This plan assumes worker-1 will define monorepo/package/API boundaries and worker-3 will define docs/course cadence and acceptance checklist.

## Outcome

Deliver a staged execution plan for taking an empty repository to a usable JavaScript 3D WebGL ECS game engine, where every stage ships a small Next.js demo and has explicit validation standards before the team advances.

## Scope Boundary

Worker-2 owns:
- Vertical phase breakdown from zero to engine MVP.
- Demo expectation per phase, framed as Next.js examples.
- Validation gates: automated tests, manual demo checks, performance targets, regression checks.

Worker-2 does not own:
- Final monorepo/package/API architecture decisions; defer to worker-1.
- Course/docs sequencing, commit-module rhythm, and global risk checklist; defer to worker-3.
- Any implementation, scaffolding, source edits, or dependency installation in this task.

## Phase Strategy

Use vertical slices. Each phase must expose one coherent user-visible demo, not only internal libraries. The demo should prove the engine contract under browser conditions and give future contributors a regression target.

### Phase 0 — Project Readiness and Test Harness Plan

**Goal:** Before implementation starts, agree on runnable workspace, package scripts, browser test strategy, and demo conventions.

**Next.js demo:** No runtime feature demo yet. Define the planned demo host shape only: a Next.js app with one route per phase/demo and a shared demo selection page.

**Validation standards:**
- `typecheck` script exists and runs across engine packages and demos.
- `lint` script exists and covers source, tests, and demo app.
- `test` script exists for unit tests.
- Browser/e2e smoke runner is selected for WebGL-capable checks.
- CI matrix documents which WebGL checks are deterministic headless checks versus manual/visual checks.
- Stop condition: no engine feature work begins until basic scripts and CI expectations are defined.

### Phase 1 — WebGL Rendering Bootstrap

**Goal:** Establish the smallest render loop that can create a WebGL context, clear the canvas, compile/link shaders, upload vertex buffers, and draw a primitive.

**Next.js demo:** `01-render-bootstrap` route with a responsive canvas rendering a colored triangle or quad, plus visible status text for WebGL support, frame count, and initialization errors.

**Validation standards:**
- Unit tests cover shader compile/link error reporting and buffer setup validation with mocks or isolated helpers.
- Browser smoke test opens the demo, confirms the canvas mounts, no console errors occur, and a frame is rendered.
- Manual visual check confirms non-black deterministic primitive rendering.
- Failure behavior: unsupported WebGL shows a clear fallback message instead of crashing.

### Phase 2 — Math, Transform, Camera, and Mesh Basics

**Goal:** Add stable math primitives and scene-transform flow needed by both renderer and ECS systems.

**Next.js demo:** `02-transform-camera` route rendering a rotating cube or wireframe object with orbit/perspective camera controls limited to deterministic defaults.

**Validation standards:**
- Unit tests cover vector/matrix/quaternion or chosen math-adapter behavior at API boundaries.
- Snapshot/golden tests cover transform composition for parent/child relationships if hierarchy is introduced.
- Browser smoke test confirms the cube/object remains visible after resize and after several animation frames.
- Performance baseline records average frame time for the simple scene on local/dev CI hardware where possible.

### Phase 3 — ECS Core and Render-System Integration

**Goal:** Introduce the ECS kernel: entity IDs, components, systems, queries, lifecycle, and a render system that consumes transform/render components.

**Next.js demo:** `03-ecs-moving-entities` route spawning several entities with `Transform`, `MeshRenderer`, and motion/rotation components; systems update them in the render loop.

**Validation standards:**
- Unit tests cover entity creation/destruction, component add/remove, query membership updates, and deterministic system order.
- Integration test runs a small world for fixed ticks and asserts component state changes.
- Browser smoke test confirms entities appear and animate without leaking duplicate systems or entities on route remount.
- Regression check verifies destroyed entities stop rendering and are no longer returned by queries.

### Phase 4 — Materials, Textures, and Asset Loading

**Goal:** Add practical rendering resources: materials, shader variants or material descriptors, textures, and basic async asset loading.

**Next.js demo:** `04-materials-assets` route showing multiple textured/materialized meshes, including a loading state and an intentional missing-asset fallback.

**Validation standards:**
- Unit tests cover asset-cache hit/miss behavior, load failure paths, and resource disposal contracts.
- Browser smoke test confirms assets load, fallback material appears for missing assets, and no unhandled promise rejection occurs.
- Manual visual check verifies texture orientation, color correctness, and resize behavior.
- Resource lifecycle check confirms route unmount releases WebGL resources according to the chosen disposal API.

### Phase 5 — Game Loop, Time, Input, and Interactive ECS Systems

**Goal:** Provide game-facing primitives: fixed/variable timestep policy, keyboard/pointer input, and ECS systems that consume input and time.

**Next.js demo:** `05-interactive-controller` route with a controllable cube/sprite-like actor moving in a simple 3D space, with debug overlay for input state and delta time.

**Validation standards:**
- Unit tests cover timestep clamping, pause/resume behavior, and input state transitions.
- Browser/e2e test simulates keyboard/pointer input and asserts actor transform changes.
- Demo verifies focus handling, route remount cleanup, and no stuck input after blur.
- Performance gate: stable movement under frame-time spikes via clamped delta/fixed-step policy.

### Phase 6 — Scene Composition, Debug Tools, and Inspector Hooks

**Goal:** Make demos debuggable and future games maintainable with scene setup helpers, debug overlays, system timing stats, and optional ECS inspection hooks.

**Next.js demo:** `06-debug-scene` route with toggles for wireframe/bounds/stats/entity count/system timings and a small composed scene.

**Validation standards:**
- Unit tests cover debug store/inspector adapters without coupling them to rendering internals.
- Browser smoke test toggles debug overlays and verifies the scene keeps rendering.
- Manual check confirms debug UI is useful but non-invasive and can be disabled for production builds.
- Regression check ensures inspector hooks do not mutate ECS state unless explicitly designed to do so.

### Phase 7 — Mini Game Vertical Slice

**Goal:** Prove the engine can support a small complete game loop rather than isolated tech demos.

**Next.js demo:** `07-mini-game` route implementing a minimal playable scene such as collect targets, avoid obstacles, or simple arena movement using only engine APIs.

**Validation standards:**
- Integration tests cover win/lose or score-state transitions with deterministic ticks.
- Browser/e2e test starts the game, performs core interaction, and verifies visible state changes.
- Manual acceptance checks: clear objective, restart path, no console errors, stable remount, acceptable frame rate.
- Stop condition: MVP engine is not called complete until the mini game uses public APIs rather than demo-only shortcuts.

### Phase 8 — Hardening, Performance, and Release Candidate

**Goal:** Stabilize APIs, improve reliability, and prepare the engine/demo suite for documented consumption.

**Next.js demo:** `08-stress-and-regression` route with entity-count scaling controls, resource churn tests, and toggles for common rendering paths.

**Validation standards:**
- Performance test records entity/render scaling at agreed thresholds.
- Browser smoke/regression suite runs all demo routes and checks no console errors.
- Memory/resource smoke check repeatedly mounts/unmounts demos and watches for obvious leaks.
- API freeze checklist is completed with worker-1 architecture/API owner.
- Docs/course checklist is completed with worker-3 docs owner.

## Cross-Phase Verification Matrix

Every implementation phase should provide the following before merge:

| Gate | Minimum Evidence | Applies Starting |
| --- | --- | --- |
| Type safety | Workspace typecheck passes | Phase 0 |
| Lint/style | Lint passes on changed source/tests/demo files | Phase 0 |
| Unit tests | Core logic has deterministic tests | Phase 1 |
| Integration tests | ECS/render/game loop interactions tested without relying only on visuals | Phase 3 |
| Browser smoke | Next.js demo route loads, no console errors, canvas active | Phase 1 |
| Manual visual acceptance | Human-visible expected scene matches phase goal | Phase 1 |
| Remount cleanup | Route unmount/remount does not duplicate loops/resources | Phase 3 |
| Performance baseline | Frame-time/entity-count baseline captured | Phase 2, expanded Phase 8 |
| Failure behavior | Unsupported/missing resources have user-visible fallback | Phase 1 and Phase 4 |

## Demo Route Contract

Each demo should include:
- Phase number and title.
- Plain-language goal.
- Canvas area with deterministic initial state.
- Status/debug panel: WebGL support, FPS/frame time, entity count when ECS exists, and last error.
- Reset/remount-safe behavior.
- A short checklist embedded in the page or adjacent docs so QA knows what to verify.

## Recommended Advancement Rules

A phase can advance when:
1. Its demo route exists and demonstrates the intended engine capability.
2. Automated validation for that phase passes.
3. Manual demo acceptance is recorded for browser behavior that tests cannot fully prove.
4. Any API or package boundary impact is acknowledged by worker-1’s architecture lane.
5. Any docs/tutorial implication is acknowledged by worker-3’s docs lane.

A phase should stop or roll back when:
- Demo requires private shortcuts that contradict public engine APIs.
- Browser smoke tests fail or show console errors.
- ECS lifecycle/resource cleanup cannot be verified.
- Performance regressions exceed agreed baseline without an explicit accepted tradeoff.

## Risks and Mitigations

- **Risk: demos become one-off examples instead of regression targets.** Mitigation: require each demo to have browser smoke checks and documented acceptance criteria.
- **Risk: ECS and renderer become coupled too early.** Mitigation: Phase 3 should integrate through components/systems only after worker-1 settles package/API boundaries.
- **Risk: WebGL tests are flaky in CI.** Mitigation: separate deterministic unit/integration tests from headless browser smoke checks and preserve manual visual checks for rendering fidelity.
- **Risk: performance work starts before correctness.** Mitigation: record baselines early but defer optimization pressure to Phase 8 unless a phase becomes unusable.
- **Risk: Next.js constraints leak into engine runtime.** Mitigation: demos host the engine; engine core should remain framework-agnostic per worker-1 architecture plan.

## Handoff to Leader

Use this plan as worker-2’s input to the final combined planning report. Recommended integration points:
- Ask worker-1 to map each phase to packages and public API surfaces.
- Ask worker-3 to map each phase to docs/course lessons, commit rhythm, and final acceptance checklist.
- Preserve this phase/demo/validation matrix as the delivery spine for implementation teams.

## Verification Performed for This Planning Task

- Repo inspection confirmed empty worktree state: only `AGENTS.md` is present, with no `package.json`, source directory, test runner, or scaffold.
- No project source files were edited.
- No implementation code, tests, package manifests, or scaffolding were created.
- Plan artifact created at `.omx/plans/worker-2-stage-demo-validation-plan.md`.

## Delegation Compliance

Subagent skip reason: Native subagent execution is not exposed as a callable tool in this worker pane, and the required probe was a small plan-only repository inspection safely completed in one serial command before drafting; no code/test implementation decisions depended on parallel child execution.
