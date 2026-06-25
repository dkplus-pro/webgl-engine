"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  createComponentType,
  createResourceType,
  createSchedule,
  createWorld,
} from "@webgl-engine/core";
import type { Entity, Schedule, World } from "@webgl-engine/core";

interface Position {
  x: number;
  y: number;
}

interface Velocity {
  x: number;
  y: number;
}

interface Sprite {
  hue: number;
  radius: number;
}

interface TickState {
  frame: number;
}

interface EntitySnapshot {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly hue: number;
  readonly radius: number;
}

const Position = createComponentType<Position>("Demo03Position");
const Velocity = createComponentType<Velocity>("Demo03Velocity");
const Sprite = createComponentType<Sprite>("Demo03Sprite");
const TickState = createResourceType<TickState>("Demo03TickState");
const ARENA_SIZE = 480;
const ENTITY_COUNT = 18;
const FIXED_DELTA_SECONDS = 1 / 60;

export function ECSMovingEntitiesDemo() {
  const frameRef = useRef<number | undefined>(undefined);
  const [snapshots, setSnapshots] = useState<readonly EntitySnapshot[]>([]);
  const [frame, setFrame] = useState(0);
  const [status, setStatus] = useState("initializing ECS world");
  const ecs = useMemo(createDemoWorld, []);

  useEffect(() => {
    let disposed = false;
    setStatus("running deterministic ECS schedule");
    setSnapshots(snapshotWorld(ecs.world));

    const loop = () => {
      if (disposed) {
        return;
      }

      ecs.schedule.run(ecs.world, FIXED_DELTA_SECONDS);
      const tick = ecs.world.requireResource(TickState).frame;
      setFrame(tick);
      setSnapshots(snapshotWorld(ecs.world));
      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      if (frameRef.current !== undefined) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = undefined;
      }
      setStatus("disposed ECS schedule");
    };
  }, [ecs]);

  return (
    <main className="demo-shell">
      <section className="hero">
        <p className="eyebrow">Lesson 03 · ECS core</p>
        <h1>ECS moving entities</h1>
        <p className="summary">
          This demo consumes <code>@webgl-engine/core</code> through its public
          package export, creates entities with Position/Velocity/Sprite
          components, and advances them through an ordered ECS schedule.
        </p>
      </section>

      <section className="arena-card" aria-label="ECS moving entities arena">
        <div
          className="arena"
          style={{ width: ARENA_SIZE, height: ARENA_SIZE }}
        >
          {snapshots.map((snapshot) => (
            <span
              key={snapshot.id}
              className="entity-dot"
              style={{
                left: snapshot.x,
                top: snapshot.y,
                width: snapshot.radius * 2,
                height: snapshot.radius * 2,
                background: `hsl(${snapshot.hue}deg 88% 62%)`,
              }}
              aria-label={`Entity ${snapshot.id}`}
            />
          ))}
        </div>
      </section>

      <dl className="status-grid" aria-label="ECS status">
        <div>
          <dt>Entities</dt>
          <dd>{snapshots.length}</dd>
        </div>
        <div>
          <dt>Fixed ticks</dt>
          <dd>{frame}</dd>
        </div>
        <div>
          <dt>Systems</dt>
          <dd>{ecs.schedule.systemLabels().join(" → ")}</dd>
        </div>
        <div>
          <dt>Lifecycle</dt>
          <dd>{status}</dd>
        </div>
        <div>
          <dt>Package boundary</dt>
          <dd>public root import only</dd>
        </div>
      </dl>
    </main>
  );
}

function createDemoWorld(): {
  readonly world: World;
  readonly schedule: Schedule;
} {
  const world = createWorld();
  const schedule = createSchedule();
  world.setResource(TickState, { frame: 0 });

  for (let index = 0; index < ENTITY_COUNT; index += 1) {
    const entity = world.createEntity();
    world
      .addComponent(entity, Position, {
        x: 28 + ((index * 67) % (ARENA_SIZE - 56)),
        y: 28 + ((index * 41) % (ARENA_SIZE - 56)),
      })
      .addComponent(entity, Velocity, {
        x: (index % 2 === 0 ? 1 : -1) * (40 + index * 3),
        y: (index % 3 === 0 ? 1 : -1) * (34 + index * 2),
      })
      .addComponent(entity, Sprite, {
        hue: (index * 32) % 360,
        radius: 7 + (index % 4),
      });
  }

  schedule
    .addSystem("tick", ({ world: currentWorld }) => {
      currentWorld.requireResource(TickState).frame += 1;
    })
    .addSystem("movement", ({ world: currentWorld, deltaTime }) => {
      for (const { components } of currentWorld.query(
        Position,
        Velocity,
        Sprite,
      )) {
        const [position, velocity, sprite] = components;
        position.x += velocity.x * deltaTime;
        position.y += velocity.y * deltaTime;

        const min = sprite.radius;
        const max = ARENA_SIZE - sprite.radius;

        if (position.x <= min || position.x >= max) {
          velocity.x *= -1;
          position.x = Math.min(Math.max(position.x, min), max);
        }
        if (position.y <= min || position.y >= max) {
          velocity.y *= -1;
          position.y = Math.min(Math.max(position.y, min), max);
        }
      }
    });

  return { world, schedule };
}

function snapshotWorld(world: World): readonly EntitySnapshot[] {
  return world.query(Position, Sprite).map(({ entity, components }) => {
    const [position, sprite] = components;
    return {
      id: entityId(entity),
      x: position.x - sprite.radius,
      y: position.y - sprite.radius,
      hue: sprite.hue,
      radius: sprite.radius,
    };
  });
}

function entityId(entity: Entity): number {
  return entity;
}
