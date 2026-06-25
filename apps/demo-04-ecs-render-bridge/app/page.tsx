import { createWorld } from "@webgl-engine/core";
import { color, vec3 } from "@webgl-engine/math";
import {
  CameraComponent,
  TransformComponent,
  createPerspectiveCamera,
  createTransform,
  extractRenderPacket,
  spawnRenderableCube,
} from "@webgl-engine/scene";

const world = createWorld();
const camera = world.createEntity();
world.addComponent(
  camera,
  TransformComponent,
  createTransform({ position: vec3(0, 0, 6) }),
);
world.addComponent(
  camera,
  CameraComponent,
  createPerspectiveCamera({ aspect: 16 / 9 }),
);
spawnRenderableCube(world, {
  position: vec3(-1, 0, 0),
  color: color(0.2, 0.7, 1),
});
spawnRenderableCube(world, {
  position: vec3(1, 0, 0),
  color: color(1, 0.6, 0.2),
});
const packet = extractRenderPacket(world);

export default function Page() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Lesson 04</p>
        <h1>ECS render bridge</h1>
        <p className="summary">
          Scene components extract a renderer-agnostic packet; WebGL never
          queries ECS directly.
        </p>
      </section>
      <section className="card">
        <div className="grid">
          <div className="stat">
            Draw commands<strong>{packet.commands.length}</strong>
          </div>
          <div className="stat">
            Camera ready<strong>{packet.camera ? "yes" : "no"}</strong>
          </div>
          <div className="stat">
            Boundary<strong>scene packet</strong>
          </div>
        </div>
        <pre>
          {JSON.stringify(
            packet.commands.map((c) => ({
              entity: c.entity,
              mesh: c.mesh.id,
              color: c.material.color,
            })),
            null,
            2,
          )}
        </pre>
      </section>
    </main>
  );
}
