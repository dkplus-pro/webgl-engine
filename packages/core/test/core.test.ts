import { describe, expect, it } from "vitest";
import {
  ECSCoreError,
  createComponentType,
  createEventQueue,
  createResourceType,
  createSchedule,
  createWorld,
} from "../src/index";

interface Position {
  x: number;
  y: number;
}

interface Velocity {
  x: number;
  y: number;
}

const Position = createComponentType<Position>("Position");
const Velocity = createComponentType<Velocity>("Velocity");
const TickCount = createResourceType<{ value: number }>("TickCount");

describe("@webgl-engine/core", () => {
  it("creates deterministic entity ids and removes destroyed entities from queries", () => {
    const world = createWorld();
    const first = world.createEntity();
    const second = world.createEntity();

    world.addComponent(first, Position, { x: 1, y: 2 });
    world.addComponent(second, Position, { x: 3, y: 4 });

    expect(world.entities()).toEqual([first, second]);
    expect(world.query(Position).map(({ entity }) => entity)).toEqual([
      first,
      second,
    ]);

    expect(world.destroyEntity(first)).toBe(true);
    expect(world.destroyEntity(first)).toBe(false);

    expect(world.hasEntity(first)).toBe(false);
    expect(world.getComponent(first, Position)).toBeUndefined();
    expect(world.query(Position).map(({ entity }) => entity)).toEqual([second]);
  });

  it("updates query membership when components are added and removed", () => {
    const world = createWorld();
    const moving = world.createEntity();
    const staticEntity = world.createEntity();

    world.addComponent(moving, Position, { x: 0, y: 0 });
    world.addComponent(staticEntity, Position, { x: 5, y: 5 });
    world.addComponent(moving, Velocity, { x: 1, y: -1 });

    expect(world.query(Position, Velocity)).toEqual([
      {
        entity: moving,
        components: [
          { x: 0, y: 0 },
          { x: 1, y: -1 },
        ],
      },
    ]);

    expect(world.removeComponent(moving, Velocity)).toBe(true);
    expect(world.query(Position, Velocity)).toEqual([]);
    expect(world.query(Position).map(({ entity }) => entity)).toEqual([
      moving,
      staticEntity,
    ]);
  });

  it("runs systems in registration order and exposes resources", () => {
    const world = createWorld();
    const schedule = createSchedule();
    const events: string[] = [];
    world.setResource(TickCount, { value: 0 });

    schedule
      .addSystem("first", ({ world: currentWorld, step }) => {
        currentWorld.requireResource(TickCount).value += 1;
        events.push(`first:${step}`);
      })
      .addSystem("second", ({ world: currentWorld, deltaTime }) => {
        events.push(
          `second:${currentWorld.requireResource(TickCount).value}:${deltaTime}`,
        );
      });

    schedule.run(world, 1 / 60);
    schedule.run(world, 1 / 60);

    expect(schedule.systemLabels()).toEqual(["first", "second"]);
    expect(world.requireResource(TickCount)).toEqual({ value: 2 });
    expect(events).toEqual([
      "first:1",
      "second:1:0.016666666666666666",
      "first:2",
      "second:2:0.016666666666666666",
    ]);
  });

  it("produces deterministic fixed-tick movement", () => {
    function buildWorld() {
      const world = createWorld();
      const entity = world.createEntity();
      world.addComponent(entity, Position, { x: 0, y: 0 });
      world.addComponent(entity, Velocity, { x: 2, y: -3 });
      return { world, entity };
    }

    const first = buildWorld();
    const second = buildWorld();
    const movement = createSchedule().addSystem("movement", ({ world }) => {
      for (const { components } of world.query(Position, Velocity)) {
        const [position, velocity] = components;
        position.x += velocity.x;
        position.y += velocity.y;
      }
    });

    const repeatMovement = createSchedule().addSystem(
      "movement",
      ({ world }) => {
        for (const { components } of world.query(Position, Velocity)) {
          const [position, velocity] = components;
          position.x += velocity.x;
          position.y += velocity.y;
        }
      },
    );

    for (let index = 0; index < 3; index += 1) {
      movement.run(first.world, 1 / 30);
      repeatMovement.run(second.world, 1 / 30);
    }

    expect(first.world.requireComponent(first.entity, Position)).toEqual(
      second.world.requireComponent(second.entity, Position),
    );
    expect(first.world.requireComponent(first.entity, Position)).toEqual({
      x: 6,
      y: -9,
    });
  });

  it("queues and drains typed events deterministically", () => {
    const queue = createEventQueue<{
      readonly type: string;
      readonly entity: number;
    }>();

    queue.publish({ type: "spawned", entity: 1 });
    queue.publish({ type: "destroyed", entity: 1 });

    expect(queue.events).toEqual([
      { type: "spawned", entity: 1 },
      { type: "destroyed", entity: 1 },
    ]);
    expect(queue.drain()).toEqual([
      { type: "spawned", entity: 1 },
      { type: "destroyed", entity: 1 },
    ]);
    expect(queue.events).toEqual([]);

    queue.publish({ type: "spawned", entity: 2 });
    queue.clear();
    expect(queue.events).toEqual([]);
  });

  it("rejects invalid world and schedule operations with readable errors", () => {
    const world = createWorld();
    const schedule = createSchedule();

    expect(() => createComponentType(" ")).toThrow(ECSCoreError);
    expect(() =>
      world.addComponent(404 as never, Position, { x: 0, y: 0 }),
    ).toThrow(/not alive/);
    expect(() => world.requireResource(TickCount)).toThrow(/TickCount/);
    expect(() => schedule.run(world, Number.NaN)).toThrow(/deltaTime/);
  });
});
