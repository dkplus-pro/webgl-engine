import { describe, expect, it } from "vitest";
import {
  composeMat4,
  lookAtMat4,
  perspectiveMat4,
  quatFromAxisAngle,
  transform,
  transformPoint,
  vec3,
} from "../src/index";

describe("@webgl-engine/math", () => {
  it("composes translation, rotation, and scale into a stable transform matrix", () => {
    const model = composeMat4(
      transform({
        position: vec3(2, 3, 4),
        rotation: quatFromAxisAngle(vec3(0, 1, 0), Math.PI),
        scale: vec3(2, 2, 2),
      }),
    );
    expect(transformPoint(model, vec3(1, 0, 0))[0]).toBeCloseTo(0);
    expect(transformPoint(model, vec3(1, 0, 0))[1]).toBeCloseTo(3);
    expect(transformPoint(model, vec3(1, 0, 0))[2]).toBeCloseTo(4);
  });

  it("creates deterministic camera matrices", () => {
    const projection = perspectiveMat4(Math.PI / 3, 16 / 9, 0.1, 100);
    const view = lookAtMat4(vec3(0, 0, 5), vec3(0, 0, 0));
    expect(projection[0]).toBeCloseTo(0.9742785);
    expect(view[14]).toBeCloseTo(-5);
  });

  it("rejects invalid perspective parameters", () => {
    expect(() => perspectiveMat4(Math.PI / 3, 0, 0.1, 100)).toThrow(
      /Invalid perspective/,
    );
  });
});
