# 课程课时路线图

## 1. 课程定位

这门课程以“从零实现一个 JS 3D WebGL ECS 游戏引擎”为主线。每个课时都对应一个可运行 demo 或一个清晰工程模块，读者可以通过提交历史逐步学习。

每个课时必须包含：

- 学习目标
- 引擎能力
- 涉及 packages/apps
- 核心概念
- 实现步骤摘要
- demo 验收方式
- 常见错误
- 本课提交/标签

## 2. 课时总览

| 课时      | 模块/阶段             | Demo                        | 学习重点                                          | 提交建议                                    |
| --------- | --------------------- | --------------------------- | ------------------------------------------------- | ------------------------------------------- |
| Lesson 00 | 工程基线              | 无功能 demo                 | Turborepo、workspace、Rollup、课程结构            | `chore(repo): setup monorepo baseline`      |
| Lesson 01 | WebGL 启动            | `01-render-bootstrap`       | canvas、context、shader、buffer、draw             | `feat(render-webgl): draw first primitive`  |
| Lesson 02 | Math/Transform/Camera | `02-transform-camera`       | Vec/Mat/Quat、MVP matrix、camera                  | `feat(math): add transform and camera math` |
| Lesson 03 | ECS Core              | `03-ecs-moving-entities`    | entity、component、query、system、schedule        | `feat(core): implement ecs core`            |
| Lesson 04 | ECS 渲染桥            | `04-ecs-render-bridge`      | render extraction、draw command、scene components | `feat(scene): render ecs entities`          |
| Lesson 05 | Assets/Materials      | `05-materials-assets`       | texture、material、asset states、dispose          | `feat(assets): load textures and materials` |
| Lesson 06 | Loop/Input            | `06-interactive-controller` | timestep、input diff、interactive system          | `feat(input): add interactive controls`     |
| Lesson 07 | Devtools/Debug        | `07-debug-scene`            | stats、overlay、inspector hooks                   | `feat(devtools): add debug overlay`         |
| Lesson 08 | Mini Game             | `08-mini-game`              | game state、rules、public API integration         | `feat(app): build mini game vertical slice` |
| Lesson 09 | Hardening/Release     | `09-stress-and-regression`  | performance、browser smoke、npm release           | `chore(release): prepare engine packages`   |

## 2.1 课时文档状态

已匹配当前主线实现：

- [Lesson 00 — Monorepo baseline](./lesson-00-monorepo-baseline.md)
- [Lesson 01 — WebGL render bootstrap](./lesson-01-render-bootstrap.md)
- [Lesson 02 — Transform camera](./lesson-02-transform-camera.md)
- [Lesson 03 — ECS core](./lesson-03-ecs-core.md)
- [Lesson 04 — ECS render bridge](./lesson-04-ecs-render-bridge.md)
- [Lesson 05 — Materials assets](./lesson-05-materials-assets.md)
- [Lesson 06 — Loop input](./lesson-06-loop-input.md)
- [Lesson 07 — Debug scene](./lesson-07-debug-scene.md)
- [Lesson 08 — Mini game](./lesson-08-mini-game.md)
- [Lesson 09 — Stress and regression](./lesson-09-stress-and-regression.md)

后续课时文档已建立，但必须在对应实现 lane 合并后按实际 public exports、demo 名称和验证命令复核：

- [Lesson 02 — Math、Transform、Camera 与 3D 第一帧](./lesson-02-transform-camera.md)
- [Lesson 03 — ECS Core、World、Query 与系统调度](./lesson-03-ecs-core.md)
- [Lesson 04 — 从 ECS 到 Render Packet 的边界设计](./lesson-04-ecs-render-bridge.md)
- [Lesson 05 — Assets、Texture、Material 与资源生命周期](./lesson-05-materials-assets.md)
- [Lesson 06 — Game Loop、时间步与输入状态](./lesson-06-loop-input.md)
- [Lesson 07 — Devtools、Stats、Inspector 与可观察性](./lesson-07-debug-scene.md)
- [Lesson 08 — Mini Game：用 Public API 组装完整游戏切片](./lesson-08-mini-game.md)
- [Lesson 09 — Hardening、Performance 与 Release Candidate](./lesson-09-hardening-release.md)

## 3. Lesson 模板

后续每个课时建议使用以下结构：

```markdown
# Lesson NN — Title

## 学习目标

## 本课交付

- Engine module:
- Demo:
- Validation:

## 核心概念

## 实现步骤

## Demo 验收

## 自动验证

## 常见错误

## 延伸练习

## 本课提交
```

## 5. 课程与提交节奏

建议每个模块以一个“学习 checkpoint”提交完成，提交时必须同步：

- package 源码
- tests
- demo
- lesson docs
- 必要 ADR

如果一个模块过大，可以拆成多个提交，但最终 checkpoint 必须满足：

1. demo 跑通。
2. 测试和构建通过。
3. 课程课时能指导读者复现。
4. 提交信息能看出学习目标。

建议标签：

```text
lesson-00-monorepo-baseline
lesson-01-render-bootstrap
lesson-02-transform-camera
lesson-03-ecs-core
lesson-04-ecs-render-bridge
lesson-05-assets-materials
lesson-06-loop-input
lesson-07-debug-scene
lesson-08-mini-game
lesson-09-release-hardening
```

## 6. 课程验收清单

- [x] 读者能在 Lesson 00 理解最终要做什么、怎么运行 demo、怎么验证。
- [x] 每个新 public concept 都有定义，并链接到首次出现的课时。
- [x] 每个 demo 有明确“应该看到什么”。
- [x] 每个 demo 有明确“如何验证没有坏”。
- [x] 课程区分 stable API、experimental API 和 internal 实现细节。
- [x] WebGL context、shader、asset、ECS lifecycle、game loop cleanup 的失败路径都有说明。
- [x] 课程路径和代码提交/tag 对齐，读者可以按历史 diff 学习。

## 7. 风险与防偏

| 风险                       | 表现                        | 处理方式                                       |
| -------------------------- | --------------------------- | ---------------------------------------------- |
| 文档滞后                   | demo 能跑但课时缺失         | docs 是 done 的一部分，不能后补                |
| 过早抽象                   | 初学者看不到 WebGL/ECS 原理 | 先讲 raw WebGL 和 simple ECS，再加 façade      |
| API 不稳定却写入 reference | 后续破坏学习信任            | unstable 内容只写 course notes，不进 reference |
| demo 只靠肉眼              | 回归不可控                  | 每个 demo 至少有 browser smoke 和验收清单      |
| Next.js 污染引擎           | package 引入 React/Next     | demo 只托管 canvas；engine framework-neutral   |
| 性能优化过早               | MVP 被架构拖慢              | 记录 baseline，优化放到 hardening 阶段         |
