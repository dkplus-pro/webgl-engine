"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createEngine, createSpriteEntity } from "@webgl-engine/engine";
import type { Engine, EngineFrame, RenderPacket2D } from "@webgl-engine/engine";

type DemoStatus =
  | {
      readonly state: "booting";
      readonly frameCount: 0;
      readonly packets: readonly RenderPacket2D[];
    }
  | {
      readonly state: "running";
      readonly frameCount: number;
      readonly packets: readonly RenderPacket2D[];
    }
  | {
      readonly state: "unsupported";
      readonly frameCount: 0;
      readonly packets: readonly RenderPacket2D[];
      readonly error: string;
    };

function deferStatusUpdate(update: () => void): void {
  window.setTimeout(update, 0);
}

export function EcsRenderBridgeDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const bridgeEntities = useMemo(
    () => [
      createSpriteEntity({
        id: "camera-grid",
        name: "Camera-space backdrop",
        position: { x: 0, y: 0 },
        size: { x: 1.75, y: 1.15 },
        color: { r: 0.08, g: 0.14, b: 0.26, a: 0.85 },
        layer: -5,
      }),
      createSpriteEntity({
        id: "player-ship",
        name: "Player ship",
        position: { x: -0.34, y: -0.12 },
        size: { x: 0.34, y: 0.28 },
        color: { r: 0.16, g: 0.8, b: 1 },
        layer: 4,
      }),
      createSpriteEntity({
        id: "beacon",
        name: "Render beacon",
        position: { x: 0.44, y: 0.26 },
        size: { x: 0.24, y: 0.24 },
        color: { r: 1, g: 0.58, b: 0.18 },
        layer: 8,
      }),
    ],
    [],
  );
  const [status, setStatus] = useState<DemoStatus>({
    state: "booting",
    frameCount: 0,
    packets: [],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      deferStatusUpdate(() =>
        setStatus({
          state: "unsupported",
          frameCount: 0,
          packets: [],
          error: "Canvas element was not mounted.",
        }),
      );
      return undefined;
    }

    try {
      const engine = createEngine({
        canvas,
        initialEntities: bridgeEntities,
        clearColor: { r: 0.015, g: 0.025, b: 0.055, a: 1 },
        onFrame(frame: EngineFrame) {
          setStatus({
            state: "running",
            frameCount: frame.frameNumber,
            packets: frame.renderPackets,
          });
        },
        onError(error: Error) {
          setStatus({
            state: "unsupported",
            frameCount: 0,
            packets: [],
            error: error.message,
          });
        },
      });
      engineRef.current = engine;
      engine.start();
    } catch (error) {
      deferStatusUpdate(() =>
        setStatus({
          state: "unsupported",
          frameCount: 0,
          packets: [],
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [bridgeEntities]);

  return (
    <main className="demo-shell">
      <section className="hero">
        <p className="eyebrow">Lesson 04 · ECS render bridge</p>
        <h1>Scene components become render packets</h1>
        <p className="summary">
          This demo imports only <code>@webgl-engine/engine</code>. The scene
          layer extracts sprite components into render packets, and the engine
          submits those packets to the WebGL renderer without the app
          deep-importing any internals.
        </p>
      </section>

      <section className="viewport-card" aria-label="ECS render bridge output">
        <canvas
          ref={canvasRef}
          className="render-canvas"
          aria-label="ECS render packet canvas"
        />
        {status.state === "unsupported" ? (
          <div className="fallback" role="alert">
            <strong>Bridge fallback</strong>
            <span>{status.error}</span>
          </div>
        ) : null}
      </section>

      <dl className="status-grid" aria-label="Bridge status">
        <div>
          <dt>Engine status</dt>
          <dd>{status.state}</dd>
        </div>
        <div>
          <dt>Engine frames</dt>
          <dd>{status.frameCount}</dd>
        </div>
        <div>
          <dt>Render packets</dt>
          <dd>{status.packets.length}</dd>
        </div>
      </dl>

      <section className="packet-list" aria-label="Extracted render packets">
        <h2>Extracted packets</h2>
        <ul>
          {status.packets.map((packet) => (
            <li key={String(packet.entityId)}>
              <strong>{packet.label ?? packet.entityId}</strong>
              <span>layer {packet.layer}</span>
              <code>
                ({packet.position.x.toFixed(2)}, {packet.position.y.toFixed(2)})
              </code>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
