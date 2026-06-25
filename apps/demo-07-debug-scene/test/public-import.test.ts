import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const appRoot = process.cwd();
const sourceRoots = [join(appRoot, "app"), join(appRoot, "test")];
const publicPackages = ["@webgl-engine/assets","@webgl-engine/devtools","@webgl-engine/input"];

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

describe("demo-07-debug-scene public boundaries", () => {
  it("uses package root exports and no deep imports across app sources", () => {
    const files = sourceRoots.flatMap(collectSourceFiles);
    const imports = files.map((file) => ({
      file: relative(appRoot, file),
      source: readFileSync(file, "utf8"),
    }));

    for (const packageName of publicPackages) {
      expect(
        imports.some(({ source }) =>
          source.includes(`from "${packageName}"`) || source.includes(`from '${packageName}'`),
        ),
      ).toBe(true);
    }

    const deepImports = imports.filter(({ source }) =>
      /from ["'](?:@webgl-engine\/assets|@webgl-engine\/devtools|@webgl-engine\/input)\//.test(source),
    );

    expect(deepImports).toEqual([]);
  });
});
