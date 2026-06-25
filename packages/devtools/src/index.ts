export interface FrameStatsSnapshot {
  readonly frames: number;
  readonly lastDeltaMs: number;
  readonly averageDeltaMs: number;
  readonly fps: number;
  readonly minDeltaMs: number;
  readonly maxDeltaMs: number;
}

export interface DebugOverlayState {
  readonly enabled: boolean;
  readonly showBounds: boolean;
  readonly showWireframe: boolean;
}

export interface DebugSceneCounts {
  readonly entities: number;
  readonly components: number;
  readonly drawCalls?: number;
}

export interface DebugSnapshot {
  readonly label: string;
  readonly overlay: DebugOverlayState;
  readonly stats: FrameStatsSnapshot;
  readonly scene: DebugSceneCounts;
  readonly assets?: unknown;
  readonly input?: unknown;
}

export class FrameStatsTracker {
  private frames = 0;
  private totalDeltaMs = 0;
  private lastDeltaMs = 0;
  private minDeltaMs = Number.POSITIVE_INFINITY;
  private maxDeltaMs = 0;

  record(deltaMs: number): FrameStatsSnapshot {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new Error("Frame delta must be a finite non-negative number.");
    }
    this.frames += 1;
    this.totalDeltaMs += deltaMs;
    this.lastDeltaMs = deltaMs;
    this.minDeltaMs = Math.min(this.minDeltaMs, deltaMs);
    this.maxDeltaMs = Math.max(this.maxDeltaMs, deltaMs);
    return this.snapshot();
  }

  snapshot(): FrameStatsSnapshot {
    const averageDeltaMs = this.frames === 0 ? 0 : this.totalDeltaMs / this.frames;
    return {
      frames: this.frames,
      lastDeltaMs: this.lastDeltaMs,
      averageDeltaMs,
      fps: averageDeltaMs === 0 ? 0 : 1000 / averageDeltaMs,
      minDeltaMs: this.frames === 0 ? 0 : this.minDeltaMs,
      maxDeltaMs: this.maxDeltaMs,
    };
  }
}

export class DebugOverlayController {
  private state: DebugOverlayState = {
    enabled: true,
    showBounds: false,
    showWireframe: false,
  };

  get snapshot(): DebugOverlayState {
    return this.state;
  }

  setEnabled(enabled: boolean): DebugOverlayState {
    this.state = { ...this.state, enabled };
    return this.state;
  }

  toggleBounds(): DebugOverlayState {
    this.state = { ...this.state, showBounds: !this.state.showBounds };
    return this.state;
  }

  toggleWireframe(): DebugOverlayState {
    this.state = { ...this.state, showWireframe: !this.state.showWireframe };
    return this.state;
  }
}

export function createFrameStatsTracker(): FrameStatsTracker {
  return new FrameStatsTracker();
}

export function createDebugOverlayController(): DebugOverlayController {
  return new DebugOverlayController();
}

export function createDebugSnapshot(options: {
  readonly label: string;
  readonly overlay: DebugOverlayState;
  readonly stats: FrameStatsSnapshot;
  readonly scene: DebugSceneCounts;
  readonly assets?: unknown;
  readonly input?: unknown;
}): DebugSnapshot {
  return {
    label: options.label,
    overlay: options.overlay,
    stats: options.stats,
    scene: options.scene,
    assets: options.assets,
    input: options.input,
  };
}

export function formatFrameStats(stats: FrameStatsSnapshot): string {
  return `${stats.frames} frames · ${stats.fps.toFixed(1)} fps · ${stats.lastDeltaMs.toFixed(1)} ms`;
}
