# Lesson 05 — Assets、Texture、Material 与资源生命周期

## 学习目标

- 设计异步资源加载状态：loading、ready、error、disposed。
- 引入 material/texture 概念，让 mesh 不再只有硬编码颜色。
- 理解 CPU asset、GPU resource、cache handle 与 release/dispose 的关系。
- 给 missing asset 和加载失败建立可预测 fallback。

## 本课交付

- Engine modules: `packages/assets`，并按需扩展 `packages/scene` 与 `packages/render-webgl` 的 material/texture 支持。
- Demo: `apps/demo-05-materials-assets`。
- Validation: asset cache/release 测试、失败路径测试、texture/material smoke、demo public-import 测试、Next build、全仓库 typecheck/lint。

> 当前文档约束：loader contract、handle 类型和 material 字段必须以实际 package root exports 为准。实现合并前，本课只规定状态机和验收行为，不虚构稳定 API 名称。

## Public API snapshot（合并前复核）

当前 assets lane 暴露的 root exports 包括：

- Types/interfaces: `AssetState`、`AssetHandle<T>`、`AssetRecord<T>`、`AssetSnapshot`、`AssetLoader<T>`、`TextureDescriptor`、`MaterialDescriptor`。
- Error/class/factories: `AssetError`、`AssetServer`、`createAssetServer`、`createJsonAssetLoader`、`createMaterial`。
- `AssetServer` behavior: register loader、load、get/tryGet、release、snapshot、dispose。

Docs should describe asset state as `loading | ready | error | disposed` and material descriptors as CPU-side data; renderer GPU upload remains a separate boundary.

## 核心概念

### Asset handle

Handle 是 app 和 engine 持有资源的间接引用。它让资源可以被缓存、复用和释放，而不是把 promise、ImageBitmap 或 WebGLTexture 直接散落到 demo 里。

### Loading state

资源加载不能只有成功路径。课程实现至少要能表达 loading、ready、error 和 disposed，并确保失败不会产生 unhandled rejection。

### GPU lifecycle

加载图片是 CPU/浏览器资源，上传 texture 是 GPU 资源。route unmount 或 asset release 时，GPU resource 必须按约定释放。

## 实现步骤

1. 创建 `packages/assets`，实现无 renderer 绑定的 asset 状态、cache 和 loader contract。
2. 在 renderer/scene 边界加入 material/texture 数据流，但 loader 不直接写 WebGL 细节。
3. 为 cache hit/miss、失败状态、release/dispose 建立测试。
4. 创建 `demo-05-materials-assets`，展示多个 materialized meshes、loading UI 和 missing asset fallback。
5. 在 smoke 脚本或测试中覆盖资源失败不会崩溃。

## Demo 验收

运行：

```bash
pnpm --filter demo-05-materials-assets dev
```

浏览器应看到多个带材质或贴图的物体。故意缺失的资源应显示 fallback 状态，不应出现 unhandled promise rejection 或整页崩溃。

## 自动验证

```bash
pnpm --filter @webgl-engine/assets test
pnpm --filter @webgl-engine/render-webgl test
pnpm --filter demo-05-materials-assets test
pnpm --filter demo-05-materials-assets build
pnpm build
pnpm typecheck
pnpm test
pnpm lint
```

## 常见错误

- loader 内部直接创建 WebGLTexture，导致 assets package 依赖 renderer。
- 多个实体引用同一资源时，release 计数或 cache 状态错误。
- 加载失败 promise 没有 catch，测试偶尔失败。
- route unmount 后 Image/texture 继续保留，造成资源泄漏。

## 延伸练习

给 asset cache 增加一个调试 snapshot，供 Lesson 07 overlay 展示资源数量和状态。

## 本课提交

`feat(assets): load textures and materials`
