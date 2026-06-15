# Worker-3 Planning Report — Docs/Course Design, Commit Cadence, Risks, Acceptance Checklist

## Scope and Evidence

- Task: plan a from-zero JS 3D WebGL ECS game engine in strict planning mode.
- Worker-3 lane: docs/course design, module commit rhythm, risks, and acceptance checklist.
- Out of scope for this lane: monorepo/package/API/architecture boundaries (worker-1), phase breakdown with Next.js demos and validation standards (worker-2), implementation code, scaffold creation, or source modification.
- Repository evidence: current worktree is greenfield/empty except `AGENTS.md`; no `package.json`, `README.md`, docs tree, tests, demos, or source files exist yet.


## Assumptions and Contract Boundaries

- Assumption: this is a greenfield repository; docs paths below are planned future artifacts, not files created by this worker.
- Assumption: final package names, public API terms, and demo route names will come from worker-1/worker-2 and should replace placeholder course names before implementation starts.
- Boundary: this plan does not choose package tooling, API shapes, renderer abstractions, or monorepo layout.
- Boundary: this plan does not define the official implementation phase split, Next.js demo architecture, or validation command set.
- Boundary: typecheck/lint/test requirements are specified as future gates; they cannot be executed meaningfully in the current empty repo.
- Handoff rule: any future shared documentation file should be merged by the leader after worker-1 and worker-2 outputs are aligned.

## Recommended Documentation Product

Deliver documentation as a course-first product, not as incidental API notes. The engine should be learnable through progressive, runnable milestones where each module produces both an engine capability and a teaching artifact.

### Proposed docs information architecture

1. `docs/00-orientation/`
   - Project intent: "build a minimal JS WebGL ECS engine from first principles".
   - Audience assumptions: JavaScript/TypeScript capable, basic linear algebra helpful but not required.
   - How to read the course, run demos, and compare engine packages vs demo apps.
   - Glossary: WebGL context, shader, buffer, transform, system, component, entity, resource, frame graph/render pass.

2. `docs/01-rendering-foundations/`
   - Canvas/WebGL lifecycle and failure modes.
   - Shader/program compilation and diagnostics.
   - Vertex buffers, index buffers, attributes, uniforms.
   - Camera/projection/transform mental model.
   - First triangle/cube lesson with explicit before/after screenshots from demo phases.

3. `docs/02-ecs-foundations/`
   - Entity identity and lifecycle.
   - Component storage options and why the initial version chooses one.
   - System scheduling and deterministic update order.
   - Query patterns, mutation rules, and lifecycle cleanup.
   - Debugging ECS state from demos.

4. `docs/03-engine-loop-and-resources/`
   - Main loop, fixed vs variable timestep, pause/resume, resize handling.
   - Resource loading and ownership: shaders, textures, meshes, materials.
   - Error surfaces: lost WebGL context, missing assets, shader compile/link failures.
   - Memory/disposal checklist.

5. `docs/04-scene-and-gameplay/`
   - Scene composition with ECS.
   - Input, movement, collision-lite, simple camera controls.
   - Debug overlay expectations.
   - Game-object authoring guidance without hiding ECS concepts.

6. `docs/05-quality-and-extension/`
   - Testing strategy for math/ECS/resource lifecycle.
   - Performance basics: allocations/frame, draw calls, batching expectations.
   - Plugin/extension seams after worker-1 architecture is finalized.
   - Migration notes for future WebGPU or advanced renderer lanes.

7. `docs/reference/`
   - API reference generated/maintained from source comments once code exists.
   - Stable public contracts only; avoid documenting internal experiments as API.

8. `docs/decisions/`
   - Lightweight ADRs for architecture choices that affect learners: ECS storage, renderer abstraction, package layout, demo framework, testing stack.

## Course Design Principles

- Every lesson has one new concept, one visible result, and one regression check.
- Teach engine internals before abstractions hide them.
- Keep demos intentionally small; a lesson should not require understanding future phases.
- Documentation must name failure modes, not only happy paths.
- Concepts should map to commits/tags so learners can diff the engine evolution.
- Public API docs should lag implementation until contracts stabilize; course notes may discuss experiments explicitly as temporary.

## Module Commit Cadence

Use small module branches/PRs with course checkpoints. Each module should include docs and verification in the same PR as the engine/demo change once implementation begins.

| Module | Commit/PR Shape | Required docs artifact | Expected proof |
| --- | --- | --- | --- |
| 0. Project orientation | repo setup only, no engine behavior | `docs/00-orientation/README.md`, glossary seed, contribution/course conventions | install/build/test instructions exist and run |
| 1. WebGL boot | canvas + context + clear color | rendering foundations lesson 1, browser capability notes | demo screenshot, context failure path documented |
| 2. Shader + geometry | program wrapper + triangle/cube | shader/buffer lesson, shader error guide | shader compile/link failure test or manual repro note |
| 3. Math + transforms | vectors/matrices/camera transform | transform lesson with diagrams | math unit tests, visible cube transform demo |
| 4. ECS core | entity/component/system/query basics | ECS foundations lesson and storage rationale ADR | ECS unit tests for create/query/remove/lifecycle |
| 5. Engine loop | scheduler + frame update | loop/timestep lesson | deterministic update test, pause/resume/resize notes |
| 6. Render system integration | ECS-driven renderable components | scene-to-render pipeline lesson | demo entities render through ECS, regression smoke |
| 7. Assets/resources | textures/meshes/material resources | resource lifecycle and disposal guide | loading failure handling, cleanup checklist |
| 8. Input/gameplay slice | input + movement + camera | gameplay composition lesson | playable demo flow, input edge cases documented |
| 9. Quality/perf hardening | diagnostics, debug overlay, perf checks | quality/performance guide | allocation/draw-call budget notes, CI checks |
| 10. Capstone demo | small complete scene/gamelet | capstone tutorial and troubleshooting index | E2E demo acceptance, release notes |

### Commit discipline

- Prefer one conceptual capability per PR; split when a diff mixes engine architecture, demo UI, and docs beyond reviewer capacity.
- Each PR should include:
  - `Learning objective:` one sentence.
  - `Engine capability:` one sentence.
  - `Demo evidence:` link/path to demo and screenshot/gif once available.
  - `Verification:` commands and results.
  - `Docs touched:` lesson/reference/ADR paths.
- Use tags/checkpoints such as `lesson-01-webgl-boot` after passing validation, so learners can diff against the previous lesson.
- Avoid "docs later" merges; docs are part of done for each educational module.

## Acceptance Checklist for Worker-3 Lane

A plan or future PR is acceptable when all applicable items pass:

### Course/documentation completeness

- [ ] A learner can identify prerequisites, setup steps, and the expected final engine outcome before reading implementation code.
- [ ] Every module has a learning objective, engine outcome, demo outcome, and validation evidence.
- [ ] Each new public concept is defined once in glossary/reference and linked from lessons.
- [ ] Tutorials distinguish stable API from internal implementation details.
- [ ] Failure modes are documented for WebGL context creation, shader compilation, resource loading, ECS lifecycle, frame loop timing, and cleanup/disposal.
- [ ] At least one capstone path ties rendering, ECS, input, resources, and loop behavior together.

### Commit/review readiness

- [ ] Module PRs remain reviewable: one dominant concept per PR, with docs and verification colocated.
- [ ] Commit messages or PR descriptions explain learner-facing intent, not only file changes.
- [ ] ADRs exist for decisions that would materially change the course narrative or public API.
- [ ] Tags/checkpoints can be used to navigate course history.
- [ ] Worker-1 architecture boundaries and worker-2 demo/phase validation are cross-linked before final integration.

### Verification/readiness

- [ ] Docs commands match the actual package manager and scripts chosen by worker-1/2.
- [ ] Each demo lesson includes reproducible validation, not just screenshots.
- [ ] Unit/integration/E2E expectations are documented at the lesson level once test infrastructure exists.
- [ ] Accessibility and device/browser assumptions for demos are documented.
- [ ] Known gaps and deferred advanced topics are explicit.

## Risk Register

| Risk | Why it matters | Mitigation | Owner/Interface |
| --- | --- | --- | --- |
| Course plan drifts from architecture | Learners cannot map lessons to packages/APIs | Require worker-1 API/package boundary review before final docs IA is frozen | worker-1 + worker-3 |
| Demo milestones diverge from docs | Tutorials become stale or unverifiable | Make docs part of done for each worker-2 phase/demo | worker-2 + worker-3 |
| Too much abstraction too early | Greenfield learners miss WebGL/ECS fundamentals | Sequence raw WebGL and ECS concepts before convenience wrappers | worker-3, reviewed by worker-1 |
| Unstable API documented as stable | Future refactors break course trust | Separate `course notes` from `reference`, mark experimental APIs | worker-1 + worker-3 |
| WebGL/browser variability | Demos fail on unsupported devices or context loss | Document capability checks, fallback messages, and browser support matrix | worker-2 + worker-3 |
| Math complexity stalls learners | Transforms/cameras can dominate early lessons | Add diagrams, glossary, focused unit tests, and minimal formulas per lesson | worker-3 |
| ECS performance premature optimization | Course may overfit advanced storage too early | Start simple, document tradeoff, defer optimized storage ADR until evidence exists | worker-1 + worker-3 |
| Verification becomes manual-only | Regressions slip as course grows | Require commands and automated checks per module once infra exists | worker-2 + worker-3 |
| Documentation debt compounds | Later modules inherit stale setup/API references | Add docs freshness checks to PR template and release checklist | leader/worker-3 |

## Integration Requests to Leader

- Ask worker-1 to provide canonical package names, public API boundary terms, and ADR template expectations before docs reference paths are finalized.
- Ask worker-2 to provide phase IDs/demo names so course module names and tags can align exactly.
- Merge worker plans into a single roadmap by mapping each course module to: package/API surface, Next.js demo route, validation command, and release tag.


## Delegation Review Evidence

Subagents spawned: 1 — `019eca62-b266-7ea2-9e9d-a51c5da22336` / planner sidecar review probe.

Findings integrated:

- Added explicit assumptions and boundaries for greenfield/empty-repo planning.
- Kept worker-1 architecture/API and worker-2 phase/demo validation as handoff dependencies rather than worker-3 decisions.
- Framed acceptance around docs quality, learner progression, and handoff readiness, while marking source verification commands as future gates only.
- Preserved strict no-code/no-scaffold/no-source-edit contract.

## Stop Condition

Worker-3 lane is complete when the leader has a planning report containing:

- docs/course information architecture,
- per-module commit cadence,
- risk register with mitigations and owners,
- acceptance checklist,
- explicit integration points with worker-1 and worker-2,
- no implementation code or scaffold changes.
