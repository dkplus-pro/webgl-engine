import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createEngine,
  createMiniGameController,
  createMiniGameEngine,
  createSpriteEntity,
} from "../src/index";

const packageRoot = resolve(import.meta.dirname, "..");

describe("@webgl-engine/engine", () => {
  it("ticks a headless scene and exposes render packets from the public facade", () => {
    const engine = createEngine({
      initialEntities: [
        createSpriteEntity({
          id: "hero",
          position: { x: 0.25, y: -0.5 },
          size: { x: 0.2, y: 0.3 },
          color: { r: 0.4, g: 0.8, b: 1 },
        }),
      ],
    });

    const frame = engine.tick(16, 100);

    expect(frame.frameNumber).toBe(1);
    expect(frame.renderPackets).toHaveLength(1);
    expect(frame.renderPackets[0]?.entityId).toBe("hero");
  });

  it("advances mini-game state and feeds entities into an engine tick", () => {
    const gameEngine = createMiniGameEngine();
    const frame = gameEngine.step({ moveRight: true }, 100, 200);

    expect(gameEngine.game.snapshot.entities.map((entity) => entity.id)).toEqual([
      "arena",
      "paddle",
      "ball",
    ]);
    expect(frame.renderPackets.map((packet) => packet.entityId)).toEqual([
      "arena",
      "paddle",
      "ball",
    ]);
  });

  it("supports deterministic mini-game controller snapshots without DOM or WebGL", () => {
    const game = createMiniGameController();
    const first = game.snapshot;
    const second = game.step({ moveLeft: true }, 1000 / 60);

    expect(first.status).toBe("playing");
    expect(second.entities).toHaveLength(3);
    expect(second.lives).toBe(3);
  });

  it("does not import apps, React, or Next.js", () => {
    const source = readFileSync(resolve(packageRoot, "src/index.ts"), "utf8");

    expect(source).not.toMatch(/from ["']react|from ["']next|apps\//);
  });
});
