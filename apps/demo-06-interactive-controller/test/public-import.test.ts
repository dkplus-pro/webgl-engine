import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const appRoot = process.cwd();
const sourceRoots = [join(appRoot, "app"), join(appRoot, "test")];

function collectSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) return collectSourceFiles(path);
    return /\.(tsx?|jsx?|mjs)$/.test(entry) ? [path] : [];
  });
}

describe("demo-06-interactive-controller public boundaries", () => {
  it("uses only @webgl-engine package root exports", () => {
    const files = sourceRoots.flatMap(collectSourceFiles);
    const deepImports = files
      .map((file) => ({
        file: relative(appRoot, file),
        source: readFileSync(file, "utf8"),
      }))
      .filter(({ source }) => /from ["']@webgl-engine\/[^"']+\//.test(source));

    expect(deepImports).toEqual([]);
  });
});
