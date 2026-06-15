# JS 3D WebGL ECS 游戏引擎：Monorepo / Package / API / 架构边界规划报告

> Worker-1 scope: monorepo/package/API/架构边界。  
> Mode: 严格规划模式；不写实现代码、不改项目源码、不创建脚手架。  
> Repo evidence: 当前 worktree 仅有 `AGENTS.md`；无 `package.json`、无 `tsconfig`、无测试/构建配置。计划按“空仓库从零到一”设计。

## 1. 目标结果

建立一个可渐进实现、可教学演示、可测试验证的 JavaScript/TypeScript 3D WebGL ECS 游戏引擎工程边界，使后续执行者能按阶段落地：

- 核心引擎与渲染后端解耦，避免 demo 反向污染 engine API。
- ECS、资源、渲染、场景、输入、时间循环等边界清晰，可单元测试。
- Monorepo 支持多个 package 与 Next.js demos，并保持公共 API 稳定。
- 每个模块都有明确“可交付接口、禁止依赖、验证方式、退出条件”。

## 2. 推荐 Monorepo 结构

建议采用 pnpm workspace + TypeScript project references + Changesets（发布阶段再启用），仓库根只承载工具链与工作区协议。

```text
repo/
  package.json                 # workspace scripts only；不承载业务代码
  pnpm-workspace.yaml
  tsconfig.base.json
  eslint.config.*
  vitest.config.*
  packages/
    core/                      # ECS、World、System、Scheduler、事件、数学基础接口
    render-webgl/              # WebGL1/2 后端、buffer/program/texture/capability 管理
    assets/                    # 加载器、资源缓存、生命周期、异步状态
    scene/                     # Transform、Camera、Light、Mesh、Scene graph facade
    input/                     # keyboard/mouse/pointer/gamepad 抽象
    engine/                    # public façade：组合 core/render/assets/scene/input
    math/                      # vector/matrix/quaternion/AABB 等，若不引第三方则独立
    devtools/                  # 调试 overlay、ECS inspector、render stats，后期可选
  apps/
    demo-next-basic/           # Next.js demo: minimal triangle/cube/scene
    demo-next-playground/      # 后期 playground，不作为 engine 依赖
  docs/
    architecture/
    api/
    lessons/
    adr/
  examples/
    vanilla/                   # 非 Next.js smoke example，验证 package 独立性
```

### 2.1 Workspace 依赖方向

允许方向：

```text
apps/* -> packages/engine -> packages/{core,render-webgl,assets,scene,input,math}
packages/scene -> packages/{core,math,assets}
packages/render-webgl -> packages/{math,assets?}
packages/assets -> packages/core?（仅事件/生命周期接口，避免硬依 World）
packages/input -> packages/core?（仅事件接口）
packages/core -> packages/math?（如组件存储需要数值类型；否则保持零依赖）
packages/math -> no internal deps
```

禁止方向：

- `packages/*` 不得依赖 `apps/*`。
- `core` 不得依赖 WebGL、DOM、React、Next.js。
- `render-webgl` 不得知道 React/Next.js 生命周期。
- `engine` 可组合其他包，但不应成为所有内部模块互相访问的后门。
- `scene` 可以提供渲染语义组件，但不直接调用 WebGL API。

## 3. Package 职责边界

### 3.1 `@repo/core`

职责：ECS 与执行调度的最小稳定内核。

公共概念：

- `World`: entity/component/system/resource 容器。
- `Entity`: 轻量 id + generation，支持销毁后失效检测。
- `ComponentType`: 组件注册元数据；不要绑定 class-only 模型。
- `Query`: 组件组合查询，支持 include/exclude、dirty 标记后续扩展。
- `System`: 纯 update contract，按 schedule/stage 执行。
- `Resource`: 单例资源，如 time、input state、renderer handle。
- `Schedule`: startup、preUpdate、update、postUpdate、render 等阶段。
- `EventQueue`: 引擎内短生命周期事件。

边界要求：

- 无 DOM、Canvas、WebGL、React、Next.js。
- 无具体游戏对象概念；Mesh、Camera、Transform 放在 `scene`。
- 所有错误路径可测试：重复注册、销毁实体访问、query 缓存失效。

### 3.2 `@repo/math`

职责：引擎可控的基础数学类型。

规划选项：

- MVP 可先使用最少类型：Vec2、Vec3、Mat4、Quat、Color、AABB。
- 如要采用外部库，作为 `math` 内部实现细节封装，避免公共 API 泄漏第三方类型。

边界要求：

- 不依赖 ECS 或渲染。
- API 以可复用、低分配为目标；性能优化延后但接口预留 out-param 或 mutable/immutable 策略。

### 3.3 `@repo/render-webgl`

职责：WebGL 渲染后端，不承载场景/ECS 规则。

公共概念：

- `Renderer`: 初始化 canvas/context、frame lifecycle、resize、clear、submit。
- `RenderDevice`: buffer、shader/program、texture、framebuffer、capabilities。
- `RenderPipeline`: material/program binding、draw command 排序。
- `DrawCommand`: 几何、材质、uniform、state 的提交数据。
- `RenderStats`: draw calls、triangles、shader switches、GPU capability snapshot。

边界要求：

- 不直接查询 ECS；只消费 `DrawCommand` 或 render packet。
- Context loss/restore 要纳入接口，不在 demo 层临时处理。
- WebGL1/WebGL2 差异通过 capability layer 管理。

### 3.4 `@repo/assets`

职责：资源加载、缓存、引用计数/释放、异步状态。

公共概念：

- `AssetServer`: load/get/release/status。
- `AssetHandle<T>`: 稳定引用，隐藏 URL/cache key 细节。
- Loader contracts: image、texture、JSON、shader source、future glTF。
- Asset states: idle/loading/ready/error/disposed。

边界要求：

- Loader 可注入 fetch/image 解码策略，避免测试依赖浏览器全局。
- GPU 资源创建不应直接散落在 loader；通过 render device 或 adapter 完成。

### 3.5 `@repo/scene`

职责：常用 3D 场景语义组件与从 ECS 到 render packet 的桥接。

公共概念：

- Components: Transform、Camera、Mesh、Material、Light、Name、Parent/Children。
- Systems: transform propagation、camera extraction、render extraction。
- Scene façade: 面向 demo 的便利构建层，但底层仍写入 ECS。

边界要求：

- 不直接拥有 WebGL context。
- Render extraction 输出 `DrawCommand`/render packet，而不是调用 renderer。
- Scene graph 是 ECS 上的语义层，不应成为第二套对象生命周期系统。

### 3.6 `@repo/input`

职责：平台输入事件标准化。

公共概念：

- `InputSource`: DOM adapter、future native adapter。
- `InputState`: key/button/axis/pointer snapshot。
- `InputSystem`: 每帧更新 pressed/released/held 差分。

边界要求：

- DOM listener 只在 adapter 层；core 不接触 DOM。
- 支持测试中用 synthetic source 驱动。

### 3.7 `@repo/engine`

职责：用户入口 façade，组合各低层 package。

公共概念：

- `createEngine(options)`: 创建 world、renderer、asset server、schedule。
- `Engine`: start/stop/tick/dispose、world、assets、renderer、input、scene。
- Plugin/module registration: `engine.use(plugin)` 或等价模块机制。

边界要求：

- 只暴露稳定入口；实验 API 标注 internal/unstable。
- 不把所有内部类型重新导出为无限制 surface；按用户故事控制 exports。

## 4. 公共 API 设计原则

1. **ECS-first, renderer-agnostic**: 业务逻辑系统依赖 `core`，渲染只是后端提交目标。
2. **Browser-first but framework-neutral**: 引擎支持 canvas/DOM，但不绑定 React/Next.js。
3. **Explicit lifecycle**: create/start/tick/stop/dispose、asset release、context restore 都有明确入口。
4. **Typed JavaScript ergonomics**: 源码建议 TypeScript，发布 ESM + `.d.ts`；用户可用 JS 调用。
5. **Small stable public surface**: 每个 package 用 `exports` 限制入口，禁止 deep import 依赖内部目录。
6. **Testable seams**: WebGL、fetch、time、input 都可注入 fake adapter。

## 5. 架构分层

```text
User app / Next.js demo
  ↓
@repo/engine façade
  ↓
Scene modules + Input + Assets + Renderer adapter
  ↓
@repo/core ECS schedule/world + @repo/math
  ↓
render packets / draw commands
  ↓
@repo/render-webgl device/pipeline
  ↓
Canvas WebGL context
```

关键边界：

- ECS update 与 render submit 分阶段：`preUpdate -> update -> postUpdate -> extractRender -> render`。
- `extractRender` 是 scene 与 renderer 的唯一主要桥。
- Demo 层负责 React/Next.js client boundary、canvas mount/unmount；engine 只接收 canvas 或 context provider。

## 6. API 稳定性分级

- `public`: 文档化、demo 使用、破坏需 ADR/changeset。
- `experimental`: 可供 demos 验证，命名带 unstable 或文档标注。
- `internal`: 不从 package root export，禁止跨 package deep import。

建议每个 package 的 `package.json` 规划 exports：

- `.`: public API。
- `./testing`: fake adapters/test helpers。
- `./internal/*`: 不导出；如确需共享，先抽 package 或提升为 experimental。

## 7. 初始技术决策建议

| 决策点 | 建议 | 原因 |
| --- | --- | --- |
| Workspace | pnpm workspaces | 对多 package + app 轻量、成熟 |
| Language | TypeScript 输出 ESM | JS 用户可用，同时保证 API 合约 |
| Test | Vitest + jsdom/happy-dom + fake WebGL adapter | 核心逻辑快测；WebGL 细节可分层测试 |
| Build | tsup 或 unbuild（二选一，执行前再定） | library ESM/d.ts 输出简单 |
| Demo | Next.js app 单独放 `apps/` | 与 worker-2 阶段 demo 对齐 |
| Docs | Markdown + typedoc 后期补 | 与 worker-3 课程设计对齐 |

注意：本报告不要求立即创建这些配置；只是后续执行计划的边界输入。

## 8. 模块落地顺序建议（供 leader 集成）

1. **Repo contract**: workspace、tsconfig、lint/test/build scripts、exports 约束。
2. **Core ECS MVP**: entity lifecycle、component storage、query、system schedule、time resource。
3. **Math MVP**: Vec3/Mat4/Quat/Color，足够支撑 transform/camera。
4. **Render-WebGL MVP**: context/device、shader/program、buffer、basic draw command、resize/context loss。
5. **Scene bridge MVP**: Transform/Camera/Mesh/Material + render extraction。
6. **Engine façade MVP**: create/tick/start/stop/dispose、canvas binding、plugin registration。
7. **Assets/Input MVP**: basic texture/image loading、keyboard/pointer state。
8. **Devtools/diagnostics**: render stats、ECS inspector、error surfaces。

每一步都要保持 demo 只消费 public API，不能用 deep imports 赶进度。

## 9. 接口验收标准

### Monorepo/package 验收

- 根 workspace 能安装、构建、测试所有 packages/apps。
- 每个 package 有清晰 README/API 页面和 root export。
- `core` 无 DOM/WebGL/React/Next 依赖。
- `render-webgl` 无 React/Next 依赖，且不反向依赖 `engine`。
- `apps/*` 可依赖 packages；packages 不依赖 apps。
- 禁止未声明 deep import：demo 与跨包引用只走 public exports。

### API/architecture 验收

- Engine 支持手动 `tick(delta)` 与自动 `start()` 两种驱动。
- World/system/query 可在无浏览器环境单测。
- Renderer 可通过 fake canvas/context 或 mocked device 验证命令提交。
- Context loss、dispose、asset load error 有明确错误/状态路径。
- Next.js demo 卸载页面后 engine dispose，不遗留 RAF/listener/context 资源。

## 10. 风险与缓解

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| ECS API 过早复杂化 | 拖慢 MVP，教学成本高 | 先固定 World/Entity/Component/System/Query，延迟 archetype 优化 |
| Demo 驱动反向污染架构 | 引擎绑定 React/Next | packages 不依赖 apps；demo 只走 public API |
| WebGL 状态管理散落 | 难调试、难扩展材质/管线 | 所有 GPU state 通过 `RenderDevice`/pipeline 管理 |
| Math 类型后期替换破坏 API | 大面积迁移 | `math` 独立封装，第三方库不泄漏到 public API |
| Asset 生命周期不清晰 | GPU/内存泄漏 | handle/status/release/dispose 在 MVP 即定义 |
| 课程/docs 与代码结构脱节 | 学习路径不可维护 | package 顺序与课程章节/阶段 demo 一一映射 |

## 11. 与其他 worker 的边界交付

给 worker-2（阶段拆分与 Next.js demo）：

- Demo 应放 `apps/demo-next-*`，只依赖 `@repo/engine` public API。
- 每阶段 demo 应验证一个稳定 API slice，不允许 deep import 内部模块。
- Demo 的 React client component 只负责 canvas lifecycle，把 canvas 交给 engine。

给 worker-3（docs/课程/提交节奏/风险验收）：

- 课程章节建议按 package 顺序组织：core -> math -> render -> scene -> engine -> assets/input -> demo polish。
- 每个模块文档必须包含：职责、public API、禁止依赖、测试策略、常见错误。
- ADR 应至少覆盖：ECS 存储模型、WebGL backend 边界、math 策略、workspace/build 工具。

## 12. 后续执行 stop rules

后续实现任一阶段应在以下条件满足后停止并交付审核：

- 该阶段 public API 已文档化，且 demo 不使用 internal API。
- 对应 package 有单测或可解释的验证替代。
- 根级 lint/typecheck/test/build 可运行，或明确记录尚未建立的原因。
- 没有跨 package 反向依赖或 demo-to-internal deep import。
- dispose/error/context-loss 等生命周期边界没有被临时跳过。

## 13. 本 worker 完成证据

- Repo inspection: 当前仓库为空基线，仅 `AGENTS.md`，无 package/build/test 配置。
- Artifact: `.omx/plans/webgl-ecs-engine-architecture-boundaries.md`。
- Source discipline: 未修改项目源码，未创建脚手架，仅创建规划报告。
- Delegation: 未使用 native subagent；该任务可由单一 planner 直接完成，且当前可用工具未暴露 native child-agent spawn surface。
