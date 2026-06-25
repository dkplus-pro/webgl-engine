import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const workspaceRoot = resolve(appDir, "../..");
const page = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
const component = readFileSync(resolve(appDir, "app/ecs-render-bridge-demo.tsx"), "utf8");
const source = `${page}\n${component}`;

if (!source.includes('from "@webgl-engine/engine"')) {
  throw new Error("Demo 04 must import engine from the public package root.");
}

if (/from\s+["']@webgl-engine\/(?:engine|scene|render-webgl)\//.test(source)) {
  throw new Error("Demo 04 must not deep import package internals.");
}

for (const requiredText of [
  "ECS render bridge",
  "Render packets",
  "Engine frames",
  "engineRef.current?.dispose()",
  'role="alert"',
]) {
  if (!source.includes(requiredText)) {
    throw new Error(`Demo 04 smoke check missing ${requiredText}.`);
  }
}

const packageDirs = readdirSync(resolve(workspaceRoot, "packages"));
for (const requiredPackage of ["scene", "engine", "render-webgl"]) {
  if (!packageDirs.includes(requiredPackage)) {
    throw new Error(`Demo 04 expected package ${requiredPackage}.`);
  }
}

console.log(
  "PASS demo-04 smoke: public engine import, bridge status UI, packet display, cleanup, and package presence are valid.",
);
