"use client";

import {
  createRenderer,
  isWebGLSupported,
  type RenderStats,
  type WebGLSupportStatus,
} from "@webgl-engine/render-webgl";
import { useEffect, useRef, useState } from "react";

type DemoState = {
  support: WebGLSupportStatus | null;
  stats: RenderStats;
  error: string | null;
};

export function RenderBootstrapDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<DemoState>({
    support: null,
    stats: { frame: 0, drawCalls: 0 },
    error: null,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }

    let animationFrame = 0;
    let disposed = false;
    const support = isWebGLSupported(() => canvas);
    setState((current) => ({
      ...current,
      support,
      error: support.reason ?? null,
    }));

    if (!support.supported) {
      return undefined;
    }

    try {
      const renderer = createRenderer(canvas, {
        clearColor: [0.035, 0.045, 0.075, 1],
      });

      const render = () => {
        if (disposed) {
          return;
        }
        const stats = renderer.renderFrame();
        setState({ support, stats, error: null });
        animationFrame = window.requestAnimationFrame(render);
      };

      render();

      return () => {
        disposed = true;
        window.cancelAnimationFrame(animationFrame);
        renderer.dispose();
      };
    } catch (error) {
      setState({
        support,
        stats: { frame: 0, drawCalls: 0 },
        error: error instanceof Error ? error.message : String(error),
      });
      return undefined;
    }
  }, []);

  const supportLabel = state.support?.supported
    ? `Supported (${state.support.contextKind})`
    : state.support
      ? "Unsupported"
      : "Checking…";

  return (
    <div className="demo-grid">
      <div className="canvas-panel">
        <canvas ref={canvasRef} aria-label="WebGL triangle render target" />
        {state.error ? (
          <p className="fallback">Fallback: {state.error}</p>
        ) : null}
      </div>
      <dl className="status-panel" aria-label="WebGL render status">
        <div>
          <dt>WebGL support</dt>
          <dd>{supportLabel}</dd>
        </div>
        <div>
          <dt>Frame count</dt>
          <dd>{state.stats.frame}</dd>
        </div>
        <div>
          <dt>Draw calls</dt>
          <dd>{state.stats.drawCalls}</dd>
        </div>
        <div>
          <dt>Import boundary</dt>
          <dd>Package root only</dd>
        </div>
      </dl>
    </div>
  );
}
