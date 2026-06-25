"use client";

import { useEffect, useRef, useState } from "react";
import { createMiniGameEngine } from "@webgl-engine/engine";
import type {
  Engine,
  MiniGameController,
  MiniGameInput,
  MiniGameSnapshot,
} from "@webgl-engine/engine";

type RuntimeStatus =
  | {
      readonly state: "booting";
      readonly frameCount: 0;
      readonly snapshot: MiniGameSnapshot | undefined;
    }
  | {
      readonly state: "playing";
      readonly frameCount: number;
      readonly snapshot: MiniGameSnapshot;
    }
  | {
      readonly state: "unsupported";
      readonly frameCount: 0;
      readonly snapshot: MiniGameSnapshot | undefined;
      readonly error: string;
    };

function deferStatusUpdate(update: () => void): void {
  window.setTimeout(update, 0);
}

export function MiniGameDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const gameRef = useRef<MiniGameController | null>(null);
  const keysRef = useRef<MiniGameInput>({});
  const [status, setStatus] = useState<RuntimeStatus>({
    state: "booting",
    frameCount: 0,
    snapshot: undefined,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      deferStatusUpdate(() =>
        setStatus({
          state: "unsupported",
          frameCount: 0,
          snapshot: undefined,
          error: "Canvas element was not mounted.",
        }),
      );
      return undefined;
    }

    let disposed = false;
    let frameHandle: number | undefined;

    try {
      const gameEngine = createMiniGameEngine({
        canvas,
        clearColor: { r: 0.02, g: 0.015, b: 0.04, a: 1 },
      });
      engineRef.current = gameEngine.engine;
      gameRef.current = gameEngine.game;

      const frame = (time: number) => {
        if (disposed) {
          return;
        }
        try {
          const engineFrame = gameEngine.step(keysRef.current, 1000 / 60, time);
          setStatus({
            state: "playing",
            frameCount: engineFrame.frameNumber,
            snapshot: gameEngine.game.snapshot,
          });
          frameHandle = window.requestAnimationFrame(frame);
        } catch (error) {
          setStatus({
            state: "unsupported",
            frameCount: 0,
            snapshot: gameEngine.game.snapshot,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      };

      frameHandle = window.requestAnimationFrame(frame);
    } catch (error) {
      deferStatusUpdate(() =>
        setStatus({
          state: "unsupported",
          frameCount: 0,
          snapshot: undefined,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }

    const onKeyDown = (event: KeyboardEvent) => updateKey(event, true);
    const onKeyUp = (event: KeyboardEvent) => updateKey(event, false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    function updateKey(event: KeyboardEvent, pressed: boolean): void {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        keysRef.current = { ...keysRef.current, moveLeft: pressed };
      }
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        keysRef.current = { ...keysRef.current, moveRight: pressed };
      }
      if (event.key.toLowerCase() === "r" && pressed) {
        keysRef.current = { ...keysRef.current, restart: true };
      } else if (event.key.toLowerCase() === "r") {
        keysRef.current = { ...keysRef.current, restart: false };
      }
    }

    return () => {
      disposed = true;
      if (frameHandle !== undefined) {
        window.cancelAnimationFrame(frameHandle);
      }
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      engineRef.current?.dispose();
      engineRef.current = null;
      gameRef.current = null;
    };
  }, []);

  const snapshot = status.snapshot;

  return (
    <main className="demo-shell">
      <section className="hero">
        <p className="eyebrow">Lesson 08 · Mini game vertical slice</p>
        <h1>Public engine API drives a small arcade loop</h1>
        <p className="summary">
          Use <kbd>A</kbd>/<kbd>D</kbd> or arrow keys to move the paddle. The
          demo consumes
          <code>@webgl-engine/engine</code> only, while deterministic game state
          stays testable without DOM or WebGL.
        </p>
      </section>

      <section className="viewport-card" aria-label="Mini game output">
        <canvas
          ref={canvasRef}
          className="render-canvas"
          aria-label="Mini game canvas"
        />
        {status.state === "unsupported" ? (
          <div className="fallback" role="alert">
            <strong>Mini-game fallback</strong>
            <span>{status.error}</span>
          </div>
        ) : null}
      </section>

      <dl className="status-grid" aria-label="Mini-game state">
        <div>
          <dt>Game state</dt>
          <dd>{snapshot?.status ?? status.state}</dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd>{snapshot?.score ?? 0}</dd>
        </div>
        <div>
          <dt>Lives</dt>
          <dd>{snapshot?.lives ?? 3}</dd>
        </div>
        <div>
          <dt>Engine frames</dt>
          <dd>{status.frameCount}</dd>
        </div>
      </dl>

      <button
        type="button"
        className="restart-button"
        onClick={() => {
          keysRef.current = { ...keysRef.current, restart: true };
          window.setTimeout(() => {
            keysRef.current = { ...keysRef.current, restart: false };
          }, 0);
        }}
      >
        Restart deterministic run
      </button>
    </main>
  );
}
