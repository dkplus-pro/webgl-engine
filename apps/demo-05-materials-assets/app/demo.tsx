"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createAssetServer,
  createJsonAssetLoader,
  createMaterial,
  type AssetRecord,
  type MaterialDescriptor,
  type TextureDescriptor,
} from "@webgl-engine/assets";

interface DemoState {
  readonly crate: AssetRecord<TextureDescriptor>;
  readonly missing: AssetRecord<TextureDescriptor>;
}

const textureFixtures: Record<string, TextureDescriptor> = {
  "checker.texture": {
    width: 128,
    height: 128,
    source: "procedural-checker",
    colorSpace: "srgb",
  },
};

export function Demo() {
  const server = useMemo(
    () =>
      createAssetServer([
        createJsonAssetLoader<TextureDescriptor>(textureFixtures),
      ]),
    [],
  );
  const material = useMemo<MaterialDescriptor>(
    () =>
      createMaterial("crate-material", {
        baseColor: [0.2, 0.72, 0.95, 1],
        roughness: 0.7,
      }),
    [],
  );
  const [state, setState] = useState<DemoState | undefined>();

  useEffect(() => {
    const crate = server.load<TextureDescriptor>("json", "checker.texture");
    const missing = server.load<TextureDescriptor>("json", "missing.texture");
    let cancelled = false;

    Promise.resolve()
      .then(() => Promise.resolve())
      .then(() => {
        if (!cancelled) {
          setState({ crate: server.get(crate), missing: server.get(missing) });
        }
      });

    return () => {
      cancelled = true;
      server.release(crate);
      server.release(missing);
    };
  }, [server]);

  const crateState = state?.crate.state ?? "loading";
  const missingState = state?.missing.state ?? "loading";
  const snapshot = server.snapshot();

  return (
    <main className="demo-shell">
      <section className="hero">
        <p className="eyebrow">Lesson 05 · Materials and assets</p>
        <h1>Asset lifecycle with material fallback</h1>
        <p className="summary">
          This demo consumes <code>@webgl-engine/assets</code> through its
          public package export. It loads one procedural texture, records one
          missing asset as an error state, and releases both handles on unmount.
        </p>
      </section>

      <section
        className="demo-card material-grid"
        aria-label="Material asset cards"
      >
        <article className="panel">
          <div
            className="swatch"
            aria-label="Loaded material swatch"
            style={{
              background:
                crateState === "ready"
                  ? "linear-gradient(135deg, #38bdf8 0 25%, #0f172a 25% 50%, #38bdf8 50% 75%, #0f172a 75%)"
                  : "#1e293b",
            }}
          />
          <p className="panel-label">Loaded texture</p>
          <h2>{material.name}</h2>
          <p>Status: {crateState}</p>
          <pre>{JSON.stringify(state?.crate.value ?? material, null, 2)}</pre>
        </article>

        <article className="panel" role="alert">
          <div
            className="swatch"
            aria-label="Missing asset fallback swatch"
            style={{ background: "linear-gradient(135deg, #f97316, #7f1d1d)" }}
          />
          <p className="panel-label">Missing asset fallback</p>
          <h2>Fallback material remains renderable</h2>
          <p>Status: {missingState}</p>
          <pre>
            {state?.missing.error?.message ?? "Waiting for loader result"}
          </pre>
        </article>
      </section>

      <dl className="status-grid" aria-label="Asset status">
        <div>
          <dt>Asset package</dt>
          <dd>public root import only</dd>
        </div>
        <div>
          <dt>Ready assets</dt>
          <dd>{snapshot.ready}</dd>
        </div>
        <div>
          <dt>Error assets</dt>
          <dd>{snapshot.error}</dd>
        </div>
      </dl>
    </main>
  );
}
