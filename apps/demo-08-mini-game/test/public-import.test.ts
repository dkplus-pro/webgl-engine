import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { createMiniGameController } from "@webgl-engine/engine";

const appRoot = process.cwd();
const sourceRoots = [join(appRoot, "app"), join(appRoot, "test")];

function collectSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      return collectSourceFiles(path);
    }
    return /\.(tsx?|jsx?|mjs)$/.test(entry) ? [path] : [];
  });
}

describe("demo-08-mini-game public boundaries", () => {
  it("uses the engine package root export and no package deep imports", () => {
    expect(typeof createMiniGameController).toBe("function");

    const files = sourceRoots.flatMap(collectSourceFiles);
    const imports = files.map((file) => ({
      file: relative(appRoot, file),
      source: readFileSync(file, "utf8"),
    }));

    expect(
      imports.some(({ source }) => /from ["']@webgl-engine\/engine["']/.test(source)),
    ).toBe(true);

    const deepImports = imports.filter(({ source }) =>
      /from ["']@webgl-engine\/(?:engine|scene|render-webgl)\//.test(source),
    );

    expect(deepImports).toEqual([]);
  });
});
