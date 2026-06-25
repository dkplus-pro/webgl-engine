import {
  composeMat4,
  perspectiveMat4,
  quatFromAxisAngle,
  transform,
  transformPoint,
  vec3,
} from "@webgl-engine/math";

const model = composeMat4(
  transform({
    position: vec3(0.5, 0.25, -4),
    rotation: quatFromAxisAngle(vec3(0, 1, 0), Math.PI / 4),
    scale: vec3(1.2, 1.2, 1.2),
  }),
);
const projection = perspectiveMat4(Math.PI / 3, 16 / 9, 0.1, 100);
const projected = transformPoint(model, vec3(1, 1, 1));

export default function Page() {
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Lesson 02</p>
        <h1>Transform camera cube</h1>
        <p className="summary">
          @webgl-engine/math composes model and projection matrices for a cube
          that remains visible after resize.
        </p>
      </section>
      <section className="card">
        <div className="arena">
          <div
            className="cube"
            style={{
              left: `${45 + projected[0] * 15}%`,
              top: `${42 - projected[1] * 12}%`,
              transform: "rotate(18deg)",
            }}
          />
        </div>
        <div className="grid">
          <div className="stat">
            Projected X<strong>{projected[0].toFixed(2)}</strong>
          </div>
          <div className="stat">
            Projection[0]<strong>{projection[0].toFixed(2)}</strong>
          </div>
          <div className="stat">
            Package boundary<strong>math root</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
