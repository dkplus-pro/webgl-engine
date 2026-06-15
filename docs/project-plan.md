# 项目总方案：JS 3D WebGL ECS 游戏引擎

## 1. 范围声明

本轮只做规划：不写引擎实现、不创建 Next.js app、不创建 package manifest、不安装依赖。

最终目标是建设一个可发布、可学习、可验证的 3D 游戏引擎 monorepo：

```text
repo/
  apps/                       # Next.js + React demos 和游戏成品
  packages/                   # 可发布 npm 包；Rollup 打包
  docs/                       # 课程、架构、API、ADR、验收记录
  turbo.json                  # 后续实现阶段创建
  pnpm-workspace.yaml         # 后续实现阶段创建
```

推荐实现语言：源码用 TypeScript，面向用户保持 JavaScript 友好 API，并发布 `.d.ts`。这样既满足“JS 游戏引擎”的使用体验，也能控制跨包 API 合约。

推荐渲染基线：WebGL2-first；通过 capability layer 记录可降级能力，暂不在 MVP 里承诺完整 WebGL1 兼容。

## 2. 总体交付原则

每个阶段都必须同时交付四类证据：

1. **Engine module**：一个清晰边界的引擎模块或能力。
2. **Next.js demo**：`apps/` 中一个可运行 demo，证明该能力在浏览器中成立。
3. **Validation**：自动测试、浏览器 smoke、手动视觉验收或性能基线中的必要组合。
4. **Course lesson**：`docs/course/` 中一个课时，解释概念、实现路径、常见错误和验证方式。

每个模块完成后提交一次代码。建议提交信息格式：

```text
feat(<module>): implement <capability>

docs: add lesson <nn>-<topic>
```

如果模块很小，可以将实现、demo、测试、课程放在同一个提交中；如果 diff 过大，拆成“模块实现提交”和“demo/docs 验证提交”，但 PR/阶段验收必须一起通过。

## 3. 分阶段路线图

### Phase 0 — Monorepo 与工程基线

**目标**：建立 Turborepo + workspace + Rollup library build 的基础，不实现引擎功能。

**计划内容**：

- 根目录 workspace：pnpm workspace + Turborepo。
- 根脚本：`build`、`dev`、`test`、`typecheck`、`lint`、`format`。
- 每个 package 统一 Rollup 配置约定：ESM 输出、类型声明、sourcemap、`exports`。
- Next.js demo app 约定：每个 demo 独立 app 或统一 playground 路由，后续实现时再最终选择。
- CI/本地验证策略：先定义命令，再开始功能模块。

**Demo**：无功能 demo；只需要一个后续 demo host 方案。

**验收**：

- workspace 命令可运行。
- package build 约定清晰。
- docs 记录如何新增 package、demo 和 lesson。

**课程**：Lesson 00：项目结构、monorepo、构建与学习路线。

### Phase 1 — WebGL 渲染启动

**目标**：初始化 canvas/WebGL context，完成 clear、shader 编译、buffer 上传、绘制三角形。

**Packages**：

- `packages/render-webgl`
- `packages/math` 的最小 Color/Vec 类型可选

**Demo**：`apps/demo-01-render-bootstrap` 或统一 demo app route `/01-render-bootstrap`。

画面要求：响应式 canvas 绘制彩色三角形/四边形，并展示 WebGL support、frame count、错误信息。

**验收**：

- shader compile/link 错误有可读信息。
- 浏览器打开 demo 无 console error。
- 不支持 WebGL 时显示 fallback，不崩溃。
- demo unmount 后释放 RAF/listener/context 相关资源。

**课程**：Lesson 01：Canvas、WebGL context、shader、buffer、第一帧。

### Phase 2 — 数学、Transform、Camera、Mesh 基础

**目标**：建立 3D 基础数学与可见 3D 物体。

**Packages**：

- `packages/math`
- `packages/scene` 的 Transform/Camera/Mesh 数据结构雏形
- `packages/render-webgl` 扩展 MVP draw command

**Demo**：`02-transform-camera`，渲染一个旋转 cube 或 wireframe cube。

**验收**：

- Vec3/Mat4/Quat/Color 关键运算有单元测试。
- camera projection/view 矩阵稳定。
- resize 后物体仍可见。
- 记录简单 frame-time baseline。

**课程**：Lesson 02：向量、矩阵、模型/视图/投影、相机。

### Phase 3 — ECS Core 与系统调度

**目标**：实现 ECS 内核：entity、component、query、system、schedule、resource。

**Packages**：

- `packages/core`

**Demo**：`03-ecs-moving-entities`，多个实体通过 ECS 系统移动/旋转。

**验收**：

- entity create/destroy、component add/remove、query membership、system order 有测试。
- 固定 tick 下状态变化确定。
- 销毁实体不再被 query 返回，也不再渲染。
- demo route remount 不重复注册系统或 RAF。

**课程**：Lesson 03：ECS 基础、World、Entity、Component、System、Query。

### Phase 4 — ECS 驱动渲染桥接

**目标**：用 ECS 组件驱动渲染，而不是 demo 手写 draw calls。

**Packages**：

- `packages/scene`
- `packages/engine`
- `packages/render-webgl`
- `packages/core`

**Demo**：`04-ecs-render-bridge`，实体挂载 Transform、Mesh、Material 后由 render extraction 输出 draw commands。

**验收**：

- `scene` 不直接调用 WebGL；只输出 render packet/draw command。
- `render-webgl` 不直接查询 ECS。
- demo 只使用 public API，不 deep import internal。
- engine dispose 清理 renderer、world、loop。

**课程**：Lesson 04：从 ECS 到 Render Packet 的边界设计。

### Phase 5 — Material、Texture、Asset Loading

**目标**：支持基础材质、贴图、异步资源加载、错误 fallback 与释放。

**Packages**：

- `packages/assets`
- `packages/render-webgl`
- `packages/scene`

**Demo**：`05-materials-assets`，显示多个 textured/materialized meshes，包含 loading 状态和 missing asset fallback。

**验收**：

- asset cache hit/miss、失败状态、release/dispose 有测试。
- 资源加载失败不产生 unhandled rejection。
- texture orientation/color 基本正确。
- route unmount 后 GPU resource 按约定释放。

**课程**：Lesson 05：资源加载、贴图、材质与生命周期。

### Phase 6 — Game Loop、Time、Input

**目标**：提供游戏可用的 loop、time resource、keyboard/pointer input 和 ECS input system。

**Packages**：

- `packages/input`
- `packages/engine`
- `packages/core`

**Demo**：`06-interactive-controller`，键盘/鼠标控制 3D actor 移动，页面显示 input state 与 delta time。

**验收**：

- timestep clamp、pause/resume、focus blur、pressed/released/held 状态有测试。
- browser/e2e 可模拟输入并观察 transform 改变。
- blur 后无 stuck key。
- frame spike 下运动仍稳定。

**课程**：Lesson 06：主循环、时间步、输入状态与交互系统。

### Phase 7 — Debug Tools 与 Scene Composition

**目标**：让 demo 和未来游戏可调试：stats、entity count、system timing、bounds/wireframe toggles。

**Packages**：

- `packages/devtools`（可选独立包）
- `packages/engine`
- `packages/scene`

**Demo**：`07-debug-scene`，可切换调试 overlay、bounds、stats。

**验收**：

- debug hooks 不隐式修改 ECS 状态。
- overlay 可关闭，不影响生产 build。
- browser smoke 切换 overlay 后画面继续渲染。

**课程**：Lesson 07：调试面板、性能指标与可观察性。

### Phase 8 — Mini Game Vertical Slice

**目标**：用引擎 public API 实现一个小型完整游戏切片。

**Apps**：

- `apps/game-mini-arena` 或 `apps/demo-08-mini-game`

**Demo/Game**：收集目标、躲避障碍、简单 arena movement 或类似小玩法。

**验收**：

- 游戏状态（start/play/win/lose/restart）可 deterministic tick 测试。
- e2e 可完成一次核心交互。
- 无 internal API shortcut。
- 无 console error，remount 稳定。

**课程**：Lesson 08：把渲染、ECS、资源、输入整合成游戏。

### Phase 9 — Hardening、Performance、Release Candidate

**目标**：API 稳定、性能基线、发布准备。

**内容**：

- 所有 packages 的 Rollup build、`exports`、README、CHANGELOG/changesets。
- demo regression suite。
- 性能压力 demo：entity count、draw call、resource churn。
- API freeze checklist。

**Demo**：`09-stress-and-regression`。

**验收**：

- 全部 demos browser smoke 通过。
- package build 产物可被独立示例消费。
- 发布前 dry-run 通过。
- docs/course 与 API reference 对齐。

**课程**：Lesson 09：测试、性能、发布 npm 包。

## 4. 每阶段统一验收矩阵

| Gate | 最低证据 | 起始阶段 |
| --- | --- | --- |
| Type safety | workspace typecheck 通过 | Phase 0 |
| Build | Rollup package build / Next app build 通过 | Phase 0/1 |
| Unit tests | math/ECS/assets/input 等核心逻辑有确定性测试 | Phase 1 |
| Integration tests | ECS/render/loop 交互不只靠视觉证明 | Phase 3 |
| Browser smoke | demo route 加载、无 console error、canvas active | Phase 1 |
| Manual visual acceptance | 人眼确认画面符合阶段目标 | Phase 1 |
| Remount cleanup | route unmount/remount 不重复 loop/resource/listener | Phase 3 |
| Performance baseline | frame time/entity count/draw call 记录 | Phase 2，Phase 9 强化 |
| Failure behavior | WebGL unsupported、shader error、asset missing 有 fallback | Phase 1/5 |
| Course lesson | 课时含目标、概念、步骤、验证、常见错误 | 每阶段 |

## 5. 推进与停止规则

阶段可以进入下一步的条件：

1. demo 可运行并展示阶段能力。
2. 自动验证和必要的人工验收都记录结果。
3. demo 只使用 public API。
4. package 依赖方向没有违反架构边界。
5. 对应课程课时已完成。
6. 本阶段模块已提交。

阶段必须停止修正的条件：

- demo 需要 deep import/internal shortcut 才能跑通。
- packages 依赖 apps、React 或 Next.js。
- WebGL/context/resource dispose 被临时跳过。
- 测试无法证明 ECS 生命周期或 query 正确性。
- docs 与实际命令/API 不一致。
