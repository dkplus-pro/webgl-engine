"use client";

import { useEffect, useMemo, useState } from "react";
import {
  attachDomInput,
  createInputState,
  createMovementVector,
  type InputSnapshot,
} from "@webgl-engine/input";

interface ActorState {
  readonly x: number;
  readonly y: number;
}

export function Demo() {
  const input = useMemo(() => createInputState(), []);
  const [snapshot, setSnapshot] = useState<InputSnapshot>(() =>
    input.snapshot(),
  );
  const [actor, setActor] = useState<ActorState>({ x: 108, y: 108 });

  useEffect(() => {
    const binding = attachDomInput(window, input);
    let frameHandle = 0;
    let previous = performance.now();

    const frame = (time: number) => {
      const deltaSeconds = Math.min((time - previous) / 1000, 0.05);
      previous = time;
      const movement = createMovementVector(input, {
        left: "KeyA",
        right: "KeyD",
        up: "KeyW",
        down: "KeyS",
      });
      setActor((current) => ({
        x: clamp(current.x + movement.x * 140 * deltaSeconds, 0, 216),
        y: clamp(current.y + movement.y * 140 * deltaSeconds, 0, 216),
      }));
      setSnapshot(input.snapshot());
      input.beginFrame();
      frameHandle = window.requestAnimationFrame(frame);
    };

    frameHandle = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(frameHandle);
      binding.dispose();
    };
  }, [input]);

  const movement = createMovementVector(snapshot, {
    left: "KeyA",
    right: "KeyD",
    up: "KeyW",
    down: "KeyS",
  });

  return (
    <main className="demo-shell">
      <section className="hero">
        <p className="eyebrow">Lesson 06 · Input and controller</p>
        <h1>Keyboard-controlled actor with deterministic input state</h1>
        <p className="summary">
          This demo consumes <code>@webgl-engine/input</code> through its public
          package export. Use WASD or arrow keys; blur clears held input so the
          controller never keeps a stuck key.
        </p>
      </section>

      <section
        className="demo-card controller-grid"
        aria-label="Interactive controller"
      >
        <article
          className="panel actor-stage"
          tabIndex={0}
          aria-label="Actor movement stage"
        >
          <div
            className="actor"
            aria-label="Controlled actor"
            style={{ transform: `translate(${actor.x}px, ${actor.y}px)` }}
          />
        </article>

        <article className="panel">
          <p className="panel-label">Input snapshot</p>
          <pre>{JSON.stringify(snapshot, null, 2)}</pre>
          <p className="panel-label">Movement vector</p>
          <pre>{JSON.stringify(movement, null, 2)}</pre>
        </article>
      </section>

      <dl className="status-grid" aria-label="Input status">
        <div>
          <dt>Input package</dt>
          <dd>public root import only</dd>
        </div>
        <div>
          <dt>Held keys</dt>
          <dd>{snapshot.heldKeys.join(", ") || "none"}</dd>
        </div>
        <div>
          <dt>Pointer moved</dt>
          <dd>{snapshot.pointer.moved ? "yes" : "no"}</dd>
        </div>
      </dl>
    </main>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
