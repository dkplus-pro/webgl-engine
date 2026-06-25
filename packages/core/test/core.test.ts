import { describe, expect, it } from "vitest";
import { createSchedule, createWorld, defineComponent, defineResource } from "../src/index";

interface Position { x: number; }
interface Velocity { x: number; }
const Position = defineComponent<Position>("Position");
const Velocity = defineComponent<Velocity>("Velocity");
const TickCount = defineResource<number>("TickCount");

describe("@webgl-engine/core", () => {
  it("creates entities, tracks query membership, and removes destroyed entities", () => {
    const world = createWorld();
    const moving = world.createEntity();
    const staticEntity = world.createEntity();
    world.addComponent(moving, Position, { x: 0 }).addComponent(moving, Velocity, { x: 2 });
    world.addComponent(staticEntity, Position, { x: 10 });
    expect(world.query([Position, Velocity])).toEqual([moving]);
    world.destroyEntity(moving);
    expect(world.query([Position, Velocity])).toEqual([]);
  });

  it("runs systems in deterministic order with resources", () => {
    const world = createWorld().setResource(TickCount, 0);
    const entity = world.createEntity();
    world.addComponent(entity, Position, { x: 0 }).addComponent(entity, Velocity, { x: 3 });
    const order: string[] = [];
    createSchedule()
      .addSystem("move", (w, dt) => {
        order.push("move");
        for (const id of w.query([Position, Velocity])) {
          const p = w.getComponent(id, Position);
          const v = w.getComponent(id, Velocity);
          if (p && v) p.x += v.x * dt;
        }
      })
      .addSystem("count", (w) => {
        order.push("count");
        w.setResource(TickCount, (w.getResource(TickCount) ?? 0) + 1);
      })
      .run(world, 0.5);
    expect(world.getComponent(entity, Position)?.x).toBe(1.5);
    expect(world.getResource(TickCount)).toBe(1);
    expect(order).toEqual(["move", "count"]);
  });

  it("prevents duplicate system registration", () => {
    const schedule = createSchedule().addSystem("noop", () => undefined);
    expect(() => schedule.addSystem("noop", () => undefined)).toThrow(/already registered/);
  });
});
