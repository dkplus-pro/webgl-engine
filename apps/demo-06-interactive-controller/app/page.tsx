import {
  createSchedule,
  createWorld,
  defineComponent,
  type SystemContext,
} from "@webgl-engine/core";
import { createEngine } from "@webgl-engine/engine";
import { createInputState } from "@webgl-engine/input";

const Position = defineComponent<{ x: number }>("demo.PlayerPosition");
const world = createWorld();
const player = world.createEntity();
world.addComponent(player, Position, { x: 0 });
const input = createInputState();
input.keyDown("ArrowRight");
const schedule = createSchedule().addSystem(
  "input-move",
  ({ world: currentWorld, deltaTime }: SystemContext) => {
    const p = currentWorld.getComponent(player, Position);
    if (p && input.isHeld("ArrowRight")) p.x += 10 * deltaTime;
  },
);
const engine = createEngine({ world, schedule, input, maxDeltaSeconds: 0.05 });
const tick = engine.tick(0.5);
const position = world.getComponent(player, Position);

export default function Page() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Lesson 06</p>
        <h1>Interactive controller</h1>
        <p className="summary">
          Input state and clamped engine ticks make browser controls
          deterministic under frame spikes.
        </p>
      </section>
      <section className="card">
        <div className="grid">
          <div className="stat">
            Delta clamp<strong>{tick.deltaSeconds.toFixed(2)}s</strong>
          </div>
          <div className="stat">
            Player X<strong>{position?.x.toFixed(2)}</strong>
          </div>
          <div className="stat">
            Held keys<strong>{input.heldKeys().join(", ") || "none"}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
