import type { World } from "@webgl-engine/core";

export interface FrameStats {
  readonly frameCount: number;
  readonly lastFrameMs: number;
  readonly averageFrameMs: number;
  readonly fps: number;
}

export interface DebugSnapshot {
  readonly label?: string;
  readonly entityCount: number;
  readonly systemNames: readonly string[];
  readonly frame: number;
  readonly deltaSeconds: number;
  readonly drawCalls?: number;
  readonly overlay: DebugOverlayState;
  readonly stats: FrameStats;
  readonly scene: {
    readonly entities: number;
    readonly components?: number;
    readonly drawCalls?: number;
  };
  readonly assets?: unknown;
  readonly input?: unknown;
}

export interface OverlayState {
  readonly visible: boolean;
  readonly boundsVisible: boolean;
  readonly wireframeVisible: boolean;
}

export interface DebugOverlayState {
  readonly enabled: boolean;
  readonly showBounds: boolean;
  readonly showWireframe: boolean;
}

export interface DebugOverlayController {
  readonly snapshot: DebugOverlayState;
  setEnabled(enabled: boolean): void;
  toggleBounds(): void;
  toggleWireframe(): void;
}

export function createDebugSnapshot(input: {
  readonly world?: World;
  readonly systemNames?: readonly string[];
  readonly frame?: number;
  readonly deltaSeconds?: number;
  readonly drawCalls?: number;
  readonly label?: string;
  readonly overlay?: DebugOverlayState;
  readonly stats?: FrameStats;
  readonly scene?: {
    readonly entities: number;
    readonly components?: number;
    readonly drawCalls?: number;
  };
  readonly assets?: unknown;
  readonly input?: unknown;
}): DebugSnapshot {
  const scene = input.scene ?? {
    entities: input.world?.entityCount ?? 0,
    ...(input.drawCalls === undefined ? {} : { drawCalls: input.drawCalls }),
  };

  return {
    ...(input.label === undefined ? {} : { label: input.label }),
    entityCount: input.world?.entityCount ?? scene.entities,
    systemNames: input.systemNames ?? [],
    frame: input.frame ?? input.stats?.frameCount ?? 0,
    deltaSeconds: input.deltaSeconds ?? (input.stats?.lastFrameMs ?? 0) / 1000,
    ...(input.drawCalls === undefined ? {} : { drawCalls: input.drawCalls }),
    overlay: input.overlay ?? createOverlayState(),
    stats: input.stats ?? createFrameStats(0, 0),
    scene,
    ...(input.assets === undefined ? {} : { assets: input.assets }),
    ...(input.input === undefined ? {} : { input: input.input }),
  };
}

export function toggleOverlay(
  state: OverlayState,
  key: keyof OverlayState,
): OverlayState {
  return { ...state, [key]: !state[key] };
}

export function createDebugOverlayController(
  initial: Partial<DebugOverlayState> = {},
): DebugOverlayController {
  let state = createOverlayState(initial);

  return {
    get snapshot() {
      return state;
    },
    setEnabled(enabled: boolean): void {
      state = { ...state, enabled };
    },
    toggleBounds(): void {
      state = { ...state, showBounds: !state.showBounds };
    },
    toggleWireframe(): void {
      state = { ...state, showWireframe: !state.showWireframe };
    },
  };
}

export function createFrameStatsTracker(sampleSize = 60): {
  record(frameMs: number): FrameStats;
} {
  const samples: number[] = [];
  let frameCount = 0;

  return {
    record(frameMs: number): FrameStats {
      frameCount += 1;
      samples.push(frameMs);
      if (samples.length > sampleSize) {
        samples.shift();
      }
      const average =
        samples.reduce((sum, value) => sum + value, 0) / samples.length;
      return createFrameStats(frameCount, frameMs, average);
    },
  };
}

export function formatFrameStats(stats: FrameStats): string {
  return `${stats.fps.toFixed(1)} FPS · ${stats.lastFrameMs.toFixed(1)} ms frame`;
}

export const defaultOverlayState: OverlayState = Object.freeze({
  visible: true,
  boundsVisible: false,
  wireframeVisible: false,
});

function createOverlayState(
  partial: Partial<DebugOverlayState> = {},
): DebugOverlayState {
  return {
    enabled: partial.enabled ?? true,
    showBounds: partial.showBounds ?? false,
    showWireframe: partial.showWireframe ?? false,
  };
}

function createFrameStats(
  frameCount: number,
  lastFrameMs: number,
  averageFrameMs = lastFrameMs,
): FrameStats {
  return {
    frameCount,
    lastFrameMs,
    averageFrameMs,
    fps: averageFrameMs <= 0 ? 0 : 1000 / averageFrameMs,
  };
}
