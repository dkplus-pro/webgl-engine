import { describe, expect, it, vi } from "vitest";
import { AssetCache, createJsonAssetLoader } from "../src/index";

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

  it("records failures without unhandled fallthrough and supports fallback", async () => {
    const failing = new AssetCache(createJsonAssetLoader({}));
    await expect(failing.load("missing")).rejects.toThrow(/not found/);
    expect(failing.get("missing")?.state).toBe("error");
    const fallback = new AssetCache(createJsonAssetLoader({}, { texture: "fallback" }));
    await expect(fallback.load("missing")).resolves.toEqual({ texture: "fallback" });
  });
});
