# @webgl-engine/scene

Phase 4 scene semantics for the JS 3D WebGL ECS engine course.

`@webgl-engine/scene` owns framework-neutral scene components and render extraction:

- `Transform2DComponent`, `Sprite2DComponent`, and `Camera2DComponent`.
- `createSceneWorld` for a tiny ECS-like entity store used by the bridge demos.
- `extractRenderPackets` to convert visible scene entities into sorted render packets.

The package intentionally contains no WebGL, DOM, React, Next.js, or app imports. It outputs render packets that another package can submit to a renderer.
