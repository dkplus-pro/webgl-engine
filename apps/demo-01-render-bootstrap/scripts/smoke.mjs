import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const appDir = process.cwd();
const workspaceRoot = resolve(appDir, "../..");
const packageDirs = readdirSync(resolve(workspaceRoot, "packages"));
const appDirs = readdirSync(resolve(workspaceRoot, "apps"));
const page = readFileSync(resolve(appDir, "app/page.tsx"), "utf8");
const component = readFileSync(
  resolve(appDir, "app/render-bootstrap-demo.tsx"),
  "utf8",
);
const source = `${page}\n${component}`;

if (!source.includes('from "@webgl-engine/render-webgl"')) {
  throw new Error(
    "Demo must import render-webgl from the public package root.",
  );
}

if (/from\s+["']@webgl-engine\/render-webgl\//.test(source)) {
  throw new Error("Demo must not deep import render-webgl internals.");
}

for (const requiredText of [
  "createRenderBootstrap",
  "WebGL support",
  "Frame count",
  'role="alert"',
  "controllerRef.current?.dispose()",
]) {
  if (!source.includes(requiredText)) {
    throw new Error(`Demo smoke check missing ${requiredText}.`);
  }
}

const packageDirs = readdirSync(resolve(workspaceRoot, "packages"), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const appDirs = readdirSync(resolve(workspaceRoot, "apps"), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

for (const packageDir of packageDirs) {
  const packageJson = JSON.parse(
    readFileSync(
      resolve(workspaceRoot, "packages", packageDir, "package.json"),
      "utf8",
    ),
  );
  const dependencyNames = Object.keys({
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
    ...packageJson.peerDependencies,
  });
  const forbiddenAppDeps = dependencyNames.filter(
    (name) => name === "next" || name === "react" || name === "react-dom",
  );

  if (forbiddenAppDeps.length > 0) {
    throw new Error(
      `${packageJson.name} must not depend on app/runtime packages: ${forbiddenAppDeps.join(", ")}`,
    );
  }

  if (!packageJson.exports?.["."]) {
    throw new Error(`${packageJson.name} must expose a public package root.`);
  }
}

for (const appDirName of appDirs) {
  const appSource = ["app", "test", "scripts"]
    .flatMap((sourceDir) => {
      try {
        return readdirSync(resolve(workspaceRoot, "apps", appDirName, sourceDir), {
          recursive: true,
          withFileTypes: true,
        })
          .filter((entry) => entry.isFile())
          .map((entry) =>
            readFileSync(
              resolve(entry.parentPath, entry.name),
              "utf8",
            ),
          );
      } catch {
        return [];
      }
    })
    .join("\n");

  if (/from\s+["']@webgl-engine\/[^"']+\//.test(appSource)) {
    throw new Error(
      `${appDirName} must import @webgl-engine packages from public roots only.`,
    );
  }
}

console.log(
  `PASS demo smoke: public package imports, visible status/frame/fallback UI, cleanup, and workspace package boundaries are present (${packageDirs.length} packages, ${appDirs.length} apps).`,
);
