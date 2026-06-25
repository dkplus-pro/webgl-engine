import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const source = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
if (!source.includes("Stress and regression"))
  throw new Error("Demo page is missing expected heading.");
if (/from\s+["']@webgl-engine\/[^"']+\//.test(source))
  throw new Error("Demo must not deep import package internals.");
console.log(
  "PASS demo smoke: demo-09-stress-and-regression public imports and expected UI source are present.",
);
