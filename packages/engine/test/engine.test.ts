import { describe, expect, it } from "vitest";
import {
  createSchedule,
  createWorld,
  defineComponent,
  type SystemContext,
} from "@webgl-engine/core";
import { createEngine } from "../src/index";

const Position = defineComponent<{ x: number }>("Position");

describe("@webgl-engine/engine", () => {
  it("ticks schedules with clamped timestep and clears transient input", () => {
    const world = createWorld();
    const entity = world.createEntity();
    world.addComponent(entity, Position, { x: 0 });
    const schedule = createSchedule().addSystem(
      "move",
      ({ world: currentWorld, deltaTime }: SystemContext) => {
        const pos = currentWorld.getComponent(entity, Position);
        if (pos) pos.x += deltaTime;
      },
    );
    const engine = createEngine({ world, schedule, maxDeltaSeconds: 0.1 });
    engine.input.keyDown("ArrowRight");
    const tick = engine.tick(1);
    expect(tick.deltaSeconds).toBe(0.1);
    expect(world.getComponent(entity, Position)?.x).toBe(0.1);
    expect(engine.input.wasPressed("ArrowRight")).toBe(false);
  });

  it("dispose stops and clears world state", () => {
    const engine = createEngine();
    engine.world.createEntity();
    engine.dispose();
    expect(engine.world.entityCount).toBe(0);
    expect(engine.isRunning).toBe(false);
  });
});
