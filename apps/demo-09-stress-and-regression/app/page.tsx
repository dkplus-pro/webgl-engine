import { createWorld } from "@webgl-engine/core";
import { createDebugSnapshot } from "@webgl-engine/devtools";
import { color, vec3 } from "@webgl-engine/math";
import { extractRenderPacket, spawnRenderableCube } from "@webgl-engine/scene";

const world = createWorld();
for (let i = 0; i < 64; i += 1) {
  spawnRenderableCube(world, {
    position: vec3((i % 8) - 4, Math.floor(i / 8) - 4, 0),
    color: color(0.2 + i / 100, 0.5, 1 - i / 100),
  });
}
const packet = extractRenderPacket(world);
const snapshot = createDebugSnapshot({
  world,
  frame: 240,
  deltaSeconds: 0.016,
  drawCalls: packet.commands.length,
});

export default function Page() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Lesson 09</p>
        <h1>Stress and regression</h1>
        <p className="summary">
          Release hardening validates package exports, render packet scale, and
          performance baseline metadata.
        </p>
      </section>
      <section className="card">
        <div className="grid">
          <div className="stat">
            Entities<strong>{snapshot.entityCount}</strong>
          </div>
          <div className="stat">
            Draw calls<strong>{snapshot.drawCalls}</strong>
          </div>
          <div className="stat">
            Baseline frame<strong>{snapshot.frame}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
