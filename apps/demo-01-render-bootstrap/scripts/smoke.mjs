import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const page = readFileSync(resolve("app/page.tsx"), "utf8");

if (!page.includes('from "@webgl-engine/render-webgl"')) {
  throw new Error(
    "Demo must import render-webgl from the public package root.",
  );
}

if (
  page.includes("@webgl-engine/render-webgl/src") ||
  page.includes("packages/render-webgl/src")
) {
  throw new Error("Demo must not deep import render-webgl internals.");
}

for (const requiredText of [
  'data-testid="support-status"',
  'data-testid="frame-count"',
  'role="alert"',
]) {
  if (!page.includes(requiredText)) {
    throw new Error(`Demo smoke check missing ${requiredText}.`);
  }
}

console.log(
  "PASS demo smoke: public package import, support status, frame count, and fallback alert are present.",
);
