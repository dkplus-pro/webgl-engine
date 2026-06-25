import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const workspaceRoot = resolve(appDir, "../..");
const packageDirs = readdirSync(resolve(workspaceRoot, "packages"));
const appDirs = readdirSync(resolve(workspaceRoot, "apps"));
const page = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
const component = readFileSync(
  resolve(appDir, "app/render-bootstrap-demo.tsx"),
  "utf8",
);
const source = `${page}\n${component}`;

if (!source.includes('from "@webgl-engine/render-webgl"')) {
  throw new Error(
    "Demo must import render-webgl from the public package root.",
  );
}

if (/from\s+["']@webgl-engine\/render-webgl\//.test(source)) {
  throw new Error("Demo must not deep import render-webgl internals.");
}

for (const requiredText of [
  "createRenderBootstrap",
  "WebGL support",
  "Frame count",
  'role="alert"',
  "controllerRef.current?.dispose()",
]) {
  if (!source.includes(requiredText)) {
    throw new Error(`Demo smoke check missing ${requiredText}.`);
  }
}

console.log(
  `PASS demo smoke: public package import, visible status/frame/fallback UI, cleanup,.`,
);
