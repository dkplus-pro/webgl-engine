import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const source = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
if (!source.includes("Mini arena"))
  throw new Error("Demo page is missing expected heading.");
if (/from\s+["']@webgl-engine\/[^"']+\//.test(source))
  throw new Error("Demo must not deep import package internals.");
console.log(
  "PASS demo smoke: demo-08-mini-game public imports and expected UI source are present.",
);
