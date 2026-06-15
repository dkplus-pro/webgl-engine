import { RenderBootstrapDemo } from './render-bootstrap-demo';

import { useEffect, useRef, useState } from "react";
import {
  detectWebGLSupport,
  startTriangleRenderLoop,
  type RenderStats,
} from "@webgl-engine/render-webgl";

type DemoStatus = "checking" | "running" | "unsupported" | "error";

export default function RenderBootstrapPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<DemoStatus>("checking");
  const [version, setVersion] = useState<string>("unknown");
  const [frameCount, setFrameCount] = useState(0);
  const [drawCalls, setDrawCalls] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    const support = detectWebGLSupport(canvas);
    setVersion(support.version ?? "none");

    if (!support.supported) {
      setStatus("unsupported");
      setError(support.error);
      return undefined;
    }

    setStatus("running");
    setError(null);

    const loop = startTriangleRenderLoop(canvas, {
      onFrame(stats: RenderStats) {
        setFrameCount(stats.frame);
        setDrawCalls(stats.drawCalls);
      },
      onError(loopError) {
        setStatus("error");
        setError(loopError.message);
      },
    });

    return () => {
      loop.dispose();
    };
  }, []);

  return (
    <main className="page-shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Lesson 01 · Render Bootstrap</p>
          <h1>WebGL renderer bootstrap</h1>
          <p className="summary">
            A public workspace dependency initializes a canvas, compiles
            shaders, uploads a vertex buffer, and draws the first primitive.
          </p>
        </div>
        <dl className="stats-grid" aria-label="WebGL renderer status">
          <div>
            <dt>Support</dt>
            <dd data-testid="support-status">{status}</dd>
          </div>
          <div>
            <dt>Context</dt>
            <dd>{version}</dd>
          </div>
          <div>
            <dt>Frames</dt>
            <dd data-testid="frame-count">{frameCount}</dd>
          </div>
          <div>
            <dt>Draw calls</dt>
            <dd>{drawCalls}</dd>
          </div>
        </dl>
      </section>

      <section className="canvas-card" aria-label="Rendered triangle demo">
        <canvas ref={canvasRef} aria-label="WebGL triangle canvas" />
        {error ? (
          <p role="alert" className="error-message">
            {error}
          </p>
        ) : null}
      </section>
    </main>
  );
}
