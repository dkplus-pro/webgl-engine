import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const component = readFileSync(
  resolve(appDir, "app/ecs-moving-entities-demo.tsx"),
  "utf8",
);
const page = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
const source = `${page}\n${component}`;

if (!source.includes('from "@webgl-engine/core"')) {
  throw new Error("Demo must import core from the public package root.");
}

if (/from\s+["']@webgl-engine\/core\//.test(source)) {
  throw new Error("Demo must not deep import core internals.");
}

for (const requiredText of [
  "createWorld",
  "createSchedule",
  "Position",
  "Velocity",
  "Sprite",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "ECS moving entities",
  "public root import only",
]) {
  if (!source.includes(requiredText)) {
    throw new Error(`Demo smoke check missing ${requiredText}.`);
  }
}

console.log(
  "PASS demo-03 smoke: ECS world/schedule/components, RAF cleanup, and public core import are present.",
);
