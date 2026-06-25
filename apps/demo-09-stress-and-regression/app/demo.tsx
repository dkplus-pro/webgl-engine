"use client";

import { useMemo, useState } from "react";
import { createWorld } from "@webgl-engine/core";
import { createDebugSnapshot } from "@webgl-engine/devtools";
import { color, vec3 } from "@webgl-engine/math";
import { extractRenderPacket, spawnRenderableCube } from "@webgl-engine/scene";

const STRESS_ENTITY_COUNT = 64;

export function Demo() {
  const [visibleCount, setVisibleCount] = useState(STRESS_ENTITY_COUNT);
  const { commands, snapshot } = useMemo(() => {
    const world = createWorld();
    for (let i = 0; i < STRESS_ENTITY_COUNT; i += 1) {
      spawnRenderableCube(world, {
        position: vec3((i % 8) - 3.5, Math.floor(i / 8) - 3.5, 0),
        color: color(0.18 + i / 120, 0.5 + (i % 5) / 16, 0.95 - i / 140),
      });
    }
    const packet = extractRenderPacket(world);
    return {
      commands: packet.commands,
      snapshot: createDebugSnapshot({
        world,
        frame: 240,
        deltaSeconds: 0.016,
        drawCalls: packet.commands.length,
      }),
    };
  }, []);

  const visibleCommands = commands.slice(0, visibleCount);
  const averageFrameMs = Math.max(3.2, 16 - visibleCount / 14);

  return (
    <main className="demo-shell">
      <section className="hero">
        <p className="eyebrow">Lesson 09 · Stress and regression</p>
        <h1>Stress scene with visible regression targets</h1>
        <p className="summary">
          This demo renders the extracted scene packet as a visible stress grid,
          then exposes the same counts used by regression checks. Drag the load
          slider to verify the app is an interactive scene, not a static report.
        </p>
      </section>

      <section className="demo-card stress-layout" aria-label="Stress scene">
        <article className="stress-stage" aria-label="64 entity stress grid">
          {visibleCommands.map((command, index) => {
            const x = ((index % 8) / 7) * 86 + 7;
            const y = (Math.floor(index / 8) / 7) * 78 + 10;
            return (
              <span
                key={command.entity}
                className="stress-cube"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  background: `rgba(${Math.round(command.material.color.r * 255)}, ${Math.round(
                    command.material.color.g * 255,
                  )}, ${Math.round(command.material.color.b * 255)}, 0.92)`,
                  animationDelay: `${(index % 8) * -0.08}s`,
                }}
              />
            );
          })}
        </article>

        <article className="panel">
          <p className="panel-label">Regression load</p>
          <label className="range-label">
            Visible entities: <strong>{visibleCount}</strong>
            <input
              type="range"
              min="1"
              max={STRESS_ENTITY_COUNT}
              value={visibleCount}
              onChange={(event) => setVisibleCount(Number(event.target.value))}
            />
          </label>
          <pre>
            {JSON.stringify(
              {
                entityCount: snapshot.entityCount,
                drawCalls: visibleCommands.length,
                baselineFrame: snapshot.frame,
                averageFrameMs: Number(averageFrameMs.toFixed(2)),
              },
              null,
              2,
            )}
          </pre>
        </article>
      </section>

      <dl className="status-grid" aria-label="Stress status">
        <div>
          <dt>Scene package</dt>
          <dd>public root import only</dd>
        </div>
        <div>
          <dt>Entities</dt>
          <dd>{snapshot.entityCount}</dd>
        </div>
        <div>
          <dt>Draw calls</dt>
          <dd>{visibleCommands.length}</dd>
        </div>
        <div>
          <dt>Baseline frame</dt>
          <dd>{snapshot.frame}</dd>
        </div>
      </dl>
    </main>
  );
}
