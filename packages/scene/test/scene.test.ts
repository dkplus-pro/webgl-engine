import { describe, expect, it } from "vitest";
import { createWorld } from "@webgl-engine/core";
import { color, vec3 } from "@webgl-engine/math";
import {
  CameraComponent,
  TransformComponent,
  createPerspectiveCamera,
  createTransform,
  extractRenderPacket,
  spawnRenderableCube,
} from "../src/index";

describe("@webgl-engine/scene", () => {
  it("extracts render packets without calling renderer or ECS internals", () => {
    const world = createWorld();
    const camera = world.createEntity();
    world.addComponent(
      camera,
      TransformComponent,
      createTransform({ position: vec3(0, 0, 5) }),
    );
    world.addComponent(
      camera,
      CameraComponent,
      createPerspectiveCamera({ aspect: 1 }),
    );
    const cube = spawnRenderableCube(world, {
      position: vec3(1, 2, 3),
      color: color(1, 0, 0),
    });
    const packet = extractRenderPacket(world);
    expect(packet.commands).toHaveLength(1);
    expect(packet.commands[0]?.entity).toBe(cube);
    expect(packet.commands[0]?.modelMatrix[12]).toBe(1);
    expect(packet.camera?.viewMatrix[14]).toBeCloseTo(-5);
  });
});
