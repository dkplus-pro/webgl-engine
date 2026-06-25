import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const appRoot = process.cwd();
const workspaceRoot = resolve(appRoot, "../..");
const renderPackageJson = JSON.parse(
  readFileSync(
    resolve(workspaceRoot, "packages/render-webgl/package.json"),
    "utf8",
  ),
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

describe("demo-01-render-bootstrap public boundaries", () => {
  it("uses the render-webgl package root export and no deep imports across app sources", () => {
    expect(renderPackageJson.exports?.["."]).toBeDefined();

    const files = sourceRoots.flatMap(collectSourceFiles);
    const imports = files.map((file) => ({
      file: relative(appRoot, file),
      source: readFileSync(file, "utf8"),
    }));

    expect(
      imports.some(({ source }) =>
        /from ["']@webgl-engine\/render-webgl["']/.test(source),
      ),
    ).toBe(true);
    expect(
      imports.some(({ source }) => source.includes("createRenderBootstrap")),
    ).toBe(true);

    const deepImports = imports.filter(({ source }) =>
      /from ["']@webgl-engine\/render-webgl\//.test(source),
    );

    expect(deepImports).toEqual([]);
  });
});
