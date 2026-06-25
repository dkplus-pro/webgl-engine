import { describe, expect, it } from "vitest";
import { createWorld } from "@webgl-engine/core";
import {
  createDebugSnapshot,
  defaultOverlayState,
  toggleOverlay,
} from "../src/index";

describe("@webgl-engine/devtools", () => {
  it("creates read-only debug snapshots without mutating world state", () => {
    const world = createWorld();
    world.createEntity();
    const before = world.entityCount;
    expect(
      createDebugSnapshot({
        world,
        systemNames: ["move"],
        frame: 2,
        deltaSeconds: 0.016,
      }),
    ).toMatchObject({ entityCount: 1, frame: 2 });
    expect(world.entityCount).toBe(before);
  });

  it("toggles overlay flags immutably", () => {
    const next = toggleOverlay(defaultOverlayState, "visible");
    expect(next.visible).toBe(false);
    expect(defaultOverlayState.visible).toBe(true);
  });
});
