import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const page = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
const demoFile =
  "./demo" === "./mini-game-demo" ? "mini-game-demo.tsx" : "demo.tsx";
const demo = readFileSync(resolve(appDir, "app", demoFile), "utf8");
const source = `${page}
${demo}`;

if (!source.includes("Interactive controller")) {
  throw new Error("Demo page is missing expected heading.");
}
if (!page.includes('from "./demo"') || !page.includes("<Demo />")) {
  throw new Error("Demo page must mount the client visual demo component.");
}
if (!demo.includes('"use client"')) {
  throw new Error("Visual demo must be a client component.");
}
if (!demo.includes("actor-stage")) {
  throw new Error(
    "Visual demo is missing its interactive/visual scene marker.",
  );
}
if (/from\s+["']@webgl-engine\/[^"']+\//.test(source)) {
  throw new Error("Demo must not deep import package internals.");
}
console.log(
  "PASS demo smoke: demo-06-interactive-controller mounts a client visual demo and uses public imports.",
);
