import { AssetCache, createJsonAssetLoader } from "@webgl-engine/assets";
import { createMaterial } from "@webgl-engine/scene";

const cache = new AssetCache(
  createJsonAssetLoader(
    { crate: { texture: "crate-albedo" } },
    { texture: "missing-fallback" },
  ),
);
await cache.load("crate");
await cache.load("missing");
const crate = cache.get("crate");
const fallback = cache.get("missing");
const material = createMaterial(
  crate?.asset?.texture === undefined ? {} : { textureId: crate.asset.texture },
);

export default function Page() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Lesson 05</p>
        <h1>Materials and assets</h1>
        <p className="summary">
          @webgl-engine/assets caches async results, records fallback state, and
          pairs loaded handles with scene materials.
        </p>
      </section>
      <section className="card">
        <div className="grid">
          <div className="stat">
            Crate asset<strong>{crate?.state}</strong>
          </div>
          <div className="stat">
            Fallback asset<strong>{fallback?.asset?.texture}</strong>
          </div>
          <div className="stat">
            Material texture<strong>{material.textureId}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
