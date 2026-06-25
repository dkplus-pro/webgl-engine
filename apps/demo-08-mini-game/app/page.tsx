import {
  createSchedule,
  createWorld,
  defineComponent,
  defineResource,
} from "@webgl-engine/core";
import { createEngine } from "@webgl-engine/engine";
import { vec3 } from "@webgl-engine/math";
import { TransformComponent, spawnRenderableCube } from "@webgl-engine/scene";

const Score = defineResource<number>("mini.Score");
const Goal = defineComponent<{ collected: boolean }>("mini.Goal");
const world = createWorld().setResource(Score, 0);
const player = spawnRenderableCube(world, { position: vec3(0, 0, 0) });
const goal = spawnRenderableCube(world, { position: vec3(1, 0, 0) });
world.addComponent(goal, Goal, { collected: false });
const schedule = createSchedule().addSystem(
  "collect",
  ({ world: currentWorld }) => {
    const playerTransform = currentWorld.getComponent(
      player,
      TransformComponent,
    );
    for (const entity of currentWorld.query([Goal, TransformComponent])) {
      const goalTransform = currentWorld.getComponent(
        entity,
        TransformComponent,
      );
      const goalState = currentWorld.getComponent(entity, Goal);
      if (
        playerTransform &&
        goalTransform &&
        goalState &&
        !goalState.collected &&
        Math.abs(playerTransform.position[0] - goalTransform.position[0]) <= 1
      ) {
        goalState.collected = true;
        currentWorld.setResource(
          Score,
          (currentWorld.getResource(Score) ?? 0) + 1,
        );
      }
    }
  },
);
createEngine({ world, schedule }).tick(1 / 60);

export default function Page() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Lesson 08</p>
        <h1>Mini arena</h1>
        <p className="summary">
          The vertical slice uses public ECS, engine, math, input-ready, and
          scene APIs to run deterministic game rules.
        </p>
      </section>
      <section className="card">
        <div className="grid">
          <div className="stat">
            Game state
            <strong>{world.getResource(Score) === 1 ? "win" : "play"}</strong>
          </div>
          <div className="stat">
            Score<strong>{world.getResource(Score)}</strong>
          </div>
          <div className="stat">
            Entities<strong>{world.entityCount}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
