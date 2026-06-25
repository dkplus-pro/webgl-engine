import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const page = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
const component = readFileSync(resolve(appDir, "app/mini-game-demo.tsx"), "utf8");
const source = `${page}\n${component}`;

if (!source.includes('from "@webgl-engine/engine"')) {
  throw new Error("Demo 08 must import engine from the public package root.");
}

if (/from\s+["']@webgl-engine\/(?:engine|scene|render-webgl)\//.test(source)) {
  throw new Error("Demo 08 must not deep import package internals.");
}

for (const requiredText of [
  "Mini game vertical slice",
  "Game state",
  "Score",
  "Lives",
  "Restart deterministic run",
  "window.cancelAnimationFrame(frameHandle)",
  "engineRef.current?.dispose()",
  'role="alert"',
]) {
  if (!source.includes(requiredText)) {
    throw new Error(`Demo 08 smoke check missing ${requiredText}.`);
  }
}

console.log(
  "PASS demo-08 smoke: public engine import, game state UI, restart affordance, fallback, and cleanup are valid.",
);
