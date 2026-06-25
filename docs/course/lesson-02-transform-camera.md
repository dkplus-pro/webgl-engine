# Lesson 02 — Math、Transform、Camera 与 3D 第一帧

## 学习目标

- 建立 3D 引擎最小数学层：向量、矩阵、四元数与颜色数据。
- 理解 model、view、projection 矩阵如何把局部坐标变成屏幕上的像素。
- 让 WebGL demo 从 2D 三角形升级为可旋转、可 resize 的 3D 物体。
- 保持 demo 只通过 package root public exports 消费引擎能力。

## 本课交付

- Engine module: `packages/math`，并按需扩展 `packages/render-webgl` 的 public draw-command/mesh 支持。
- Demo: `apps/demo-02-transform-camera`。
- Validation: math 单元测试、renderer 兼容测试、demo public-import 测试、Next build、全仓库 typecheck/lint。

> 当前文档约束：具体函数、类和类型名称必须以 `packages/math/src/index.ts` 与 `packages/render-webgl/src/index.ts` 的实际 root exports 为准。若实现尚未合并，本课只作为课程验收清单，不把未实现标识符写成稳定 API。

## Public API snapshot（合并前复核）

当前 math lane 暴露的 root exports 包括：

- Types: `Vec3`、`Quat`、`Mat4`、`ColorRGBA`、`Transform3D`。
- Constructors/helpers: `vec3`、`quatIdentity`、`mat4Identity`、`color`、`transform`。
- Vector math: `addVec3`、`subVec3`、`scaleVec3`、`dotVec3`、`crossVec3`、`lengthVec3`、`normalizeVec3`。
- Quaternion/matrix math: `quatFromAxisAngle`、`multiplyQuat`、`multiplyMat4`、`translationMat4`、`scaleMat4`、`rotationMat4`、`composeMat4`、`perspectiveMat4`、`lookAtMat4`、`transformPoint`。
- Utility: `clamp`。

Lesson 文本和 demo 代码应只引用这些 root exports，除非实现 lane 在合并前明确调整 public surface。

## 核心概念

### 坐标空间

本课引入四个最常见空间：

1. **Local space**：mesh 顶点原始坐标。
2. **World space**：物体经过 transform 后在世界中的位置。
3. **View space**：相机观察到的坐标。
4. **Clip space**：projection 后交给 GPU 裁剪和透视除法的坐标。

### Transform

Transform 至少由 position、rotation、scale 组成。课程实现应先追求可读和可测试，再考虑 SIMD、对象池或复杂层级缓存。

### Camera

相机负责生成 view/projection 矩阵。resize 时 aspect ratio 变化，projection 必须同步更新，否则 cube 会被拉伸或裁剪。

## 实现步骤

1. 创建 `packages/math`，提供独立、无 DOM/WebGL 依赖的数学 public entry。
2. 为向量、矩阵、四元数、颜色建立 deterministic 单元测试。
3. 在 renderer 中引入可以接收 3D 顶点、颜色/材质参数和 MVP 矩阵的公开绘制路径。
4. 创建 `demo-02-transform-camera`，通过 root imports 组合 math 与 renderer。
5. 让 demo 在 RAF 中更新旋转角度，并在 resize 后保持物体可见。
6. 记录一个轻量 frame-time baseline，供 Lesson 09 对比。

## Demo 验收

运行：

```bash
pnpm --filter demo-02-transform-camera dev
```

浏览器应看到一个持续旋转的 3D cube 或 wireframe cube。窗口 resize 后物体仍在画面内，状态区应展示当前相机/帧状态或 baseline 信息。

## 自动验证

```bash
pnpm --filter @webgl-engine/math test
pnpm --filter @webgl-engine/render-webgl test
pnpm --filter demo-02-transform-camera test
pnpm --filter demo-02-transform-camera build
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

## 常见错误

- 矩阵乘法顺序和 shader uniform 约定不一致，导致物体消失或倒置。
- 在 demo 中 deep import `src/*`，绕过 package `exports`。
- resize 只改 canvas 像素尺寸，不更新 projection aspect。
- 将第三方数学库类型泄漏为 public API，后续难以替换。

## 延伸练习

添加一个可调 FOV slider，并用测试锁定 projection matrix 在极端 aspect ratio 下仍产生有限数值。

## 本课提交

`feat(math): add transform and camera math`
