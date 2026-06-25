import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const page = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
const demoFile =
  "./mini-game-demo" === "./mini-game-demo" ? "mini-game-demo.tsx" : "demo.tsx";
const demo = readFileSync(resolve(appDir, "app", demoFile), "utf8");
const source = `${page}
${demo}`;

if (!source.includes("Mini game vertical slice")) {
  throw new Error("Demo page is missing expected heading.");
}
if (
  !page.includes('from "./mini-game-demo"') ||
  !page.includes("<MiniGameDemo />")
) {
  throw new Error("Demo page must mount the client visual demo component.");
}
if (!demo.includes('"use client"')) {
  throw new Error("Visual demo must be a client component.");
}
if (!demo.includes("viewport-card")) {
  throw new Error(
    "Visual demo is missing its interactive/visual scene marker.",
  );
}
if (/from\s+["']@webgl-engine\/[^"']+\//.test(source)) {
  throw new Error("Demo must not deep import package internals.");
}
console.log(
  "PASS demo smoke: demo-08-mini-game mounts a client visual demo and uses public imports.",
);
