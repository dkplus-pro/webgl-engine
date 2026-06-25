import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const appRoot = process.cwd();
const workspaceRoot = resolve(appRoot, "../..");
const corePackageJson = JSON.parse(
  readFileSync(resolve(workspaceRoot, "packages/core/package.json"), "utf8"),
) as { readonly exports?: Record<string, unknown> };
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

describe("demo-03-ecs-moving-entities public boundaries", () => {
  it("uses the core package root export and no deep imports across app sources", () => {
    expect(corePackageJson.exports?.["."]).toBeDefined();

    const files = sourceRoots.flatMap(collectSourceFiles);
    const imports = files.map((file) => ({
      file: relative(appRoot, file),
      source: readFileSync(file, "utf8"),
    }));

    expect(
      imports.some(({ source }) =>
        /from ["']@webgl-engine\/core["']/.test(source),
      ),
    ).toBe(true);
    expect(imports.some(({ source }) => source.includes("createWorld"))).toBe(
      true,
    );

    const deepImports = imports.filter(({ source }) =>
      /from ["']@webgl-engine\/core\//.test(source),
    );

    expect(deepImports).toEqual([]);
  });
});
