import { describe, expect, it, vi } from "vitest";
import {
  AssetError,
  createAssetServer,
  createJsonAssetLoader,
  createMaterial,
  type TextureDescriptor,
} from "../src/index";

async function flushPromises(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe("@webgl-engine/assets", () => {
  it("loads assets through registered loaders and reuses cache handles", async () => {
    const server = createAssetServer([
      createJsonAssetLoader<TextureDescriptor>({
        "crate.texture": { width: 4, height: 4, source: "checker" },
      }),
    ]);

    const first = server.load<TextureDescriptor>("json", "crate.texture");
    const second = server.load<TextureDescriptor>("json", "crate.texture");
    await flushPromises();

    expect(second).toBe(first);
    expect(server.get(first)).toMatchObject({
      state: "ready",
      refCount: 2,
      value: { width: 4, height: 4, source: "checker" },
    });
    expect(server.snapshot()).toEqual({
      total: 1,
      loading: 0,
      ready: 1,
      error: 0,
      disposed: 0,
    });
  });

  it("captures loader failures as asset error state without unhandled throws", async () => {
    const server = createAssetServer([createJsonAssetLoader({})]);
    const missing = server.load("json", "missing.texture");
    await flushPromises();

    const record = server.get(missing);
    expect(record.state).toBe("error");
    expect(record.error).toBeInstanceOf(AssetError);
    expect(record.error?.message).toMatch(/Missing json asset missing\.texture/);
  });

  it("releases references and disposes ready values exactly once", async () => {
    const dispose = vi.fn();
    const server = createAssetServer([
      {
        kind: "texture",
        load: () => ({ width: 2, height: 2, source: "inline" }),
        dispose,
      },
    ]);
    const handle = server.load<TextureDescriptor>("texture", "inline");
    server.load<TextureDescriptor>("texture", "inline");
    await flushPromises();

    expect(server.release(handle).state).toBe("ready");
    expect(dispose).not.toHaveBeenCalled();
    expect(server.release(handle)).toMatchObject({ state: "disposed", refCount: 0 });
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it("creates material descriptors with stable defaults", () => {
    const material = createMaterial("debug-green", {
      baseColor: [0.1, 0.8, 0.3, 1],
    });

    expect(material).toEqual({
      name: "debug-green",
      baseColor: [0.1, 0.8, 0.3, 1],
      texture: undefined,
      roughness: 1,
      metallic: 0,
    });
  });
});
