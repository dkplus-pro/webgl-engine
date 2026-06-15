"use client";

import { useEffect, useRef, useState } from "react";
import { createRenderBootstrap } from "@webgl-engine/render-webgl";
import type {
  RenderBootstrapController,
  RenderFrameInfo,
  WebGLContextType,
} from "@webgl-engine/render-webgl";

type DemoStatus =
  | { readonly state: "checking"; readonly frameCount: 0 }
  | {
      readonly state: "supported";
      readonly contextType: WebGLContextType;
      readonly frameCount: number;
    }
  | {
      readonly state: "unsupported";
      readonly frameCount: 0;
      readonly error: string;
    };

export function RenderBootstrapDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<RenderBootstrapController | null>(null);
  const [status, setStatus] = useState<DemoStatus>({
    state: "checking",
    frameCount: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      setStatus({
        state: "unsupported",
        frameCount: 0,
        error: "Canvas element was not mounted.",
      });
      return undefined;
    }

    try {
      const controller = createRenderBootstrap({
        canvas,
        clearColor: { r: 0.03, g: 0.05, b: 0.1, a: 1 },
        onFrame(info: RenderFrameInfo) {
          setStatus({
            state: "supported",
            contextType: info.contextType,
            frameCount: info.frameCount,
          });
        },
        onError(error: Error) {
          setStatus({
            state: "unsupported",
            frameCount: 0,
            error: error.message,
          });
        },
      });
      controllerRef.current = controller;
      setStatus({
        state: "supported",
        contextType: controller.contextType,
        frameCount: 0,
      });
    } catch (error) {
      setStatus({
        state: "unsupported",
        frameCount: 0,
        error: error instanceof Error ? error.message : String(error),
      });
    }

    return () => {
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);

  const supportLabel =
    status.state === "supported"
      ? `supported (${status.contextType})`
      : status.state;

  return (
    <main className="demo-shell">
      <section className="hero">
        <p className="eyebrow">Lesson 01 · WebGL render bootstrap</p>
        <h1>Canvas + WebGL first primitive</h1>
        <p className="summary">
          This demo consumes <code>@webgl-engine/render-webgl</code> through its
          public package export, creates a WebGL context, clears the canvas, and
          draws a colored triangle every frame.
        </p>
      </section>

      <section className="viewport-card" aria-label="WebGL render output">
        <canvas
          ref={canvasRef}
          className="render-canvas"
          aria-label="WebGL colored triangle canvas"
        />
        {status.state === "unsupported" ? (
          <div className="fallback" role="alert">
            <strong>WebGL fallback</strong>
            <span>{status.error}</span>
          </div>
        ) : null}
      </section>

      <dl className="status-grid" aria-label="Render status">
        <div>
          <dt>WebGL support</dt>
          <dd>{supportLabel}</dd>
        </div>
        <div>
          <dt>Frame count</dt>
          <dd>{status.frameCount}</dd>
        </div>
        <div>
          <dt>Package boundary</dt>
          <dd>public root import only</dd>
        </div>
      </dl>
    </main>
  );
}
