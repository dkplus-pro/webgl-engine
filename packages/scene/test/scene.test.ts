import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createSceneWorld,
  createSpriteEntity,
  extractRenderPackets,
} from "../src/index";

const packageRoot = resolve(import.meta.dirname, "..");

describe("@webgl-engine/scene", () => {
  it("extracts sorted camera-relative render packets from visible sprite entities", () => {
    const packets = extractRenderPackets(
      [
        createSpriteEntity({
          id: "foreground",
          position: { x: 4, y: 2 },
          size: { x: 2, y: 1 },
          color: { r: 1.5, g: 0.5, b: -1, a: 0.8 },
          layer: 10,
        }),
        createSpriteEntity({
          id: "background",
          position: { x: 2, y: 1 },
          size: { x: 8, y: 6 },
          color: { r: 0.1, g: 0.2, b: 0.3 },
          layer: -1,
        }),
        createSpriteEntity({
          id: "hidden",
          position: { x: 0, y: 0 },
          size: { x: 1, y: 1 },
          color: { r: 1, g: 1, b: 1 },
          visible: false,
        }),
      ],
      { camera: { target: { x: 1, y: 1 }, zoom: 2 } },
    );

    expect(packets).toEqual([
      {
        entityId: "background",
        layer: -1,
        position: { x: 2, y: 0 },
        rotation: 0,
        scale: { x: 1, y: 1 },
        size: { x: 8, y: 6 },
        color: { r: 0.1, g: 0.2, b: 0.3, a: 1 },
      },
      {
        entityId: "foreground",
        layer: 10,
        position: { x: 6, y: 2 },
        rotation: 0,
        scale: { x: 1, y: 1 },
        size: { x: 2, y: 1 },
        color: { r: 1, g: 0.5, b: 0, a: 0.8 },
      },
    ]);
  });

  it("stores entities and extracts packets without leaking renderer concerns", () => {
    const world = createSceneWorld();
    world.upsert(
      createSpriteEntity({
        id: 1,
        name: "player",
        position: { x: 0, y: 0 },
        size: { x: 1, y: 1 },
        color: { r: 0.2, g: 0.8, b: 1 },
      }),
    );

    expect(world.get(1)?.name).toBe("player");
    expect(world.extractRenderPackets()).toHaveLength(1);
    expect(world.remove(1)).toBe(true);
    expect(world.extractRenderPackets()).toHaveLength(0);
  });

  it("does not import WebGL, React, Next, or app modules", () => {
    const source = readFileSync(resolve(packageRoot, "src/index.ts"), "utf8");

    expect(source).not.toMatch(/WebGL|HTMLCanvasElement|from ["']react|from ["']next|apps\//);
  });
});
