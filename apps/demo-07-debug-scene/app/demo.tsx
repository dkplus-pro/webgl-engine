"use client";

import { useMemo, useState } from "react";
import { createAssetServer } from "@webgl-engine/assets";
import {
  createDebugOverlayController,
  createDebugSnapshot,
  createFrameStatsTracker,
  formatFrameStats,
} from "@webgl-engine/devtools";
import { createInputState } from "@webgl-engine/input";

export function Demo() {
  const overlay = useMemo(() => createDebugOverlayController(), []);
  const tracker = useMemo(() => createFrameStatsTracker(), []);
  const assets = useMemo(() => createAssetServer(), []);
  const input = useMemo(() => createInputState(), []);
  const [tick, setTick] = useState(0);

  const stats = useMemo(
    () => tracker.record(16 + (tick % 3) * 2),
    [tick, tracker],
  );
  const snapshot = createDebugSnapshot({
    label: "demo-07-debug-scene",
    overlay: overlay.snapshot,
    stats,
    scene: { entities: 4, components: 12, drawCalls: 3 },
    assets: assets.snapshot(),
    input: input.snapshot(),
  });

  return (
    <main className="demo-shell">
      <section className="hero">
        <p className="eyebrow">Lesson 07 · Devtools and debug scene</p>
        <h1>Debug overlay snapshots without mutating scene state</h1>
        <p className="summary">
          This demo consumes <code>@webgl-engine/devtools</code>,
          <code>@webgl-engine/assets</code>, and{" "}
          <code>@webgl-engine/input</code>
          through public package exports. Toggle overlay options and advance a
          deterministic stats sample without changing the scene counts.
        </p>
      </section>

      <section
        className="demo-card debug-grid"
        aria-label="Debug scene controls"
      >
        <article
          className={`overlay-preview ${snapshot.overlay.showBounds ? "bounds" : ""} ${
            snapshot.overlay.showWireframe ? "wireframe" : ""
          }`}
          aria-label="Debug overlay preview"
        >
          <p className="panel-label">Overlay preview</p>
          <h2>
            {snapshot.overlay.enabled ? "Overlay enabled" : "Overlay disabled"}
          </h2>
          <p>{formatFrameStats(snapshot.stats)}</p>
        </article>

        <article className="panel">
          <p className="panel-label">Debug controls</p>
          <p>
            <button type="button" onClick={() => setTick((value) => value + 1)}>
              Record frame
            </button>{" "}
            <button
              type="button"
              onClick={() => {
                overlay.toggleBounds();
                setTick((value) => value + 1);
              }}
            >
              Toggle bounds
            </button>{" "}
            <button
              type="button"
              onClick={() => {
                overlay.toggleWireframe();
                setTick((value) => value + 1);
              }}
            >
              Toggle wireframe
            </button>{" "}
            <button
              type="button"
              onClick={() => {
                overlay.setEnabled(!overlay.snapshot.enabled);
                setTick((value) => value + 1);
              }}
            >
              Toggle overlay
            </button>
          </p>
          <pre>{JSON.stringify(snapshot, null, 2)}</pre>
        </article>
      </section>

      <dl className="status-grid" aria-label="Debug status">
        <div>
          <dt>Devtools package</dt>
          <dd>public root import only</dd>
        </div>
        <div>
          <dt>Entities</dt>
          <dd>{snapshot.scene.entities}</dd>
        </div>
        <div>
          <dt>Draw calls</dt>
          <dd>{snapshot.scene.drawCalls}</dd>
        </div>
      </dl>
    </main>
  );
}
