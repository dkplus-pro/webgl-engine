import { RenderBootstrapDemo } from "./render-bootstrap-demo";

export default function Page() {
  return (
    <main className="page-shell">
      <section className="hero-card">
        <p className="eyebrow">JS 3D WebGL ECS Engine · Lesson 01</p>
        <h1>WebGL render bootstrap</h1>
        <p className="intro">
          A framework-neutral renderer package creates the WebGL context,
          compiles shaders, uploads a vertex buffer, and draws the first
          primitive.
        </p>
        <RenderBootstrapDemo />
      </section>
    </main>
  );
}
