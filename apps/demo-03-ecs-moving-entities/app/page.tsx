import { createSchedule, createWorld, defineComponent } from "@webgl-engine/core";

const Position = defineComponent<{ x: number; y: number }>("demo.Position");
const Velocity = defineComponent<{ x: number; y: number }>("demo.Velocity");
const world = createWorld();
for (let i = 0; i < 5; i += 1) {
  const entity = world.createEntity();
  world.addComponent(entity, Position, { x: i, y: i * 0.5 }).addComponent(entity, Velocity, { x: 1 + i, y: 0.25 });
}
createSchedule().addSystem("move", (w, dt) => {
  for (const entity of w.query([Position, Velocity])) {
    const p = w.getComponent(entity, Position);
    const v = w.getComponent(entity, Velocity);
    if (p && v) { p.x += v.x * dt; p.y += v.y * dt; }
  }
}).run(world, 0.5);
const moving = world.query([Position, Velocity]).map((entity) => ({ entity, position: world.getComponent(entity, Position) }));

export default function Page() {
  return <main><section className="hero"><p className="eyebrow">Lesson 03</p><h1>ECS moving entities</h1><p className="summary">@webgl-engine/core creates entities, components, queries, and ordered systems for deterministic movement.</p></section><section className="card"><div className="grid">{moving.map(({ entity, position }) => <div className="stat" key={entity}>Entity {entity}<strong>{position?.x.toFixed(2)}, {position?.y.toFixed(2)}</strong></div>)}</div></section></main>;
}
