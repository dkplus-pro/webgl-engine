import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const sourceRoots = ["apps", "packages"].map((dir) => join(root, dir));
const sourceFiles = [];

function collect(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      if (!["node_modules", ".next", "dist"].includes(entry)) collect(path);
      continue;
    }
    if (/\.(tsx?|jsx?|mjs)$/.test(entry)) sourceFiles.push(path);
  }
}

for (const dir of sourceRoots) collect(dir);
const deepImportPattern = /from\s+["']@webgl-engine\/([^"'/]+)\//;
const failures = sourceFiles.flatMap((file) => {
  const match = readFileSync(file, "utf8").match(deepImportPattern);
  return match ? [`${relative(root, file)} uses a deep package import`] : [];
});

if (failures.length > 0) {
  throw new Error(`Public import boundary failed:\n${failures.join("\n")}`);
}

console.log(
  `PASS public import boundary: ${sourceFiles.length} source files scanned.`,
);
