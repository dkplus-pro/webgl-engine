import { describe, expect, it, vi } from "vitest";
import {
  AssetCache,
  createJsonAssetLoader,
  createMaterial,
} from "../src/index";

describe("@webgl-engine/assets", () => {
  it("caches hits, tracks references, and disposes when released", async () => {
    const dispose = vi.fn();
    const loader = vi.fn(createJsonAssetLoader({ hero: { texture: "hero" } }));
    const cache = new AssetCache(loader, dispose);
    await Promise.all([cache.load("hero"), cache.load("hero")]);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(cache.get("hero")?.refCount).toBe(2);
    expect(cache.release("hero")).toBe(false);
    expect(cache.release("hero")).toBe(true);
    expect(dispose).toHaveBeenCalledWith({ texture: "hero" });
    expect(cache.get("hero")?.state).toBe("released");
  });

  it("creates material descriptors with stable defaults", () => {
    const material = createMaterial("debug-green", {
      baseColor: [0.1, 0.8, 0.3, 1],
    });

    expect(material).toEqual({
      name: "debug-green",
      baseColor: [0.1, 0.8, 0.3, 1],
      roughness: 1,
      metallic: 0,
    });
  });
});
