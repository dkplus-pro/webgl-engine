import { createWorld } from "@webgl-engine/core";
import {
  createDebugSnapshot,
  defaultOverlayState,
  toggleOverlay,
} from "@webgl-engine/devtools";

const world = createWorld();
world.createEntity();
world.createEntity();
const snapshot = createDebugSnapshot({
  world,
  systemNames: ["move", "extractRender"],
  frame: 42,
  deltaSeconds: 0.016,
  drawCalls: 2,
});
const hidden = toggleOverlay(defaultOverlayState, "visible");

export default function Page() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Lesson 07</p>
        <h1>Debug scene</h1>
        <p className="summary">
          @webgl-engine/devtools reports snapshots and overlay state without
          modifying ECS data.
        </p>
      </section>
      <section className="card">
        <div className="grid">
          <div className="stat">
            Entities<strong>{snapshot.entityCount}</strong>
          </div>
          <div className="stat">
            Systems<strong>{snapshot.systemNames.join(" → ")}</strong>
          </div>
          <div className="stat">
            Overlay visible<strong>{String(hidden.visible)}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
