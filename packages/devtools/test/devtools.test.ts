import { describe, expect, it } from "vitest";
import {
  createDebugOverlayController,
  createDebugSnapshot,
  createFrameStatsTracker,
  formatFrameStats,
} from "../src/index";

describe("@webgl-engine/devtools", () => {
  it("records deterministic frame statistics", () => {
    const tracker = createFrameStatsTracker();

    tracker.record(16);
    const stats = tracker.record(20);

    expect(stats).toEqual({
      frames: 2,
      lastDeltaMs: 20,
      averageDeltaMs: 18,
      fps: 1000 / 18,
      minDeltaMs: 16,
      maxDeltaMs: 20,
    });
    expect(formatFrameStats(stats)).toBe("2 frames · 55.6 fps · 20.0 ms");
  });

  it("rejects invalid frame deltas", () => {
    const tracker = createFrameStatsTracker();

    expect(() => tracker.record(Number.NaN)).toThrow(/finite non-negative/);
    expect(() => tracker.record(-1)).toThrow(/finite non-negative/);
  });

  it("toggles overlay state without mutating scene data", () => {
    const overlay = createDebugOverlayController();
    const stats = createFrameStatsTracker().record(16);
    const scene = { entities: 3, components: 8, drawCalls: 2 };

    overlay.toggleBounds();
    overlay.toggleWireframe();
    overlay.setEnabled(false);

    expect(createDebugSnapshot({ label: "debug", overlay: overlay.snapshot, stats, scene })).toEqual({
      label: "debug",
      overlay: { enabled: false, showBounds: true, showWireframe: true },
      stats,
      scene,
      assets: undefined,
      input: undefined,
    });
    expect(scene).toEqual({ entities: 3, components: 8, drawCalls: 2 });
  });
});
