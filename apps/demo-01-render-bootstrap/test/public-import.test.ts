import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createRenderBootstrap } from "@webgl-engine/render-webgl";

const demoSource = readFileSync(
  join(process.cwd(), "app/render-bootstrap-demo.tsx"),
  "utf8",
);

describe("demo-01-render-bootstrap public boundaries", () => {
  it("uses the render-webgl package root export and no deep imports", () => {
    expect(typeof createRenderBootstrap).toBe("function");
    expect(demoSource).toMatch(/from ["']@webgl-engine\/render-webgl["']/);
    expect(demoSource).not.toMatch(
      /@webgl-engine\/render-webgl\/(src|dist|internal)/,
    );
  });
});
