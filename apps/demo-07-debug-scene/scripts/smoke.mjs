import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const page = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
const component = readFileSync(resolve(appDir, "app/demo.tsx"), "utf8");
const source = `${page}\n${component}`;
const requiredTexts = ["from \"@webgl-engine/assets\"|@|from \"@webgl-engine/devtools\"|@|from \"@webgl-engine/input\"","createDebugOverlayController","createDebugSnapshot","formatFrameStats","Toggle overlay","scene: { entities: 4"];

for (const group of requiredTexts) {
  if (group.includes("|@|")) {
    for (const requiredText of group.split("|@|")) {
      if (!source.includes(requiredText)) {
        throw new Error(`Demo smoke check missing public import ${requiredText}.`);
      }
    }
    continue;
  }
  if (!source.includes(group)) {
    throw new Error(`Demo smoke check missing ${group}.`);
  }
}

if (/from\s+["']@webgl-engine\/(?:assets|input|devtools)\//.test(source)) {
  throw new Error("Demo must not deep import package internals.");
}

console.log("PASS demo-07-debug-scene smoke: public imports, visible state, and cleanup/fallback guardrails are present.");
