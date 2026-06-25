import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const workspaceRoot = process.cwd();
const workspacePackagePattern = /^@webgl-engine\/([^/]+)(?:\/(.+))?$/;
const demoPhasePattern = /^demo-(\d{2})-/;
const ignoredDirs = new Set([
  ".git",
  ".next",
  ".turbo",
  "coverage",
  "dist",
  "node_modules",
]);

const errors = [];

function fail(message) {
  errors.push(message);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function listChildDirs(path) {
  if (!existsSync(path)) {
    return [];
  }

  return readdirSync(path)
    .map((entry) => join(path, entry))
    .filter((entryPath) => statSync(entryPath).isDirectory());
}

function collectFiles(dir, predicate, result = []) {
  if (!existsSync(dir)) {
    return result;
  }

  for (const entry of readdirSync(dir)) {
    if (ignoredDirs.has(entry)) {
      continue;
    }

    const path = join(dir, entry);
    const stat = statSync(path);

    if (stat.isDirectory()) {
      collectFiles(path, predicate, result);
    } else if (predicate(path)) {
      result.push(path);
    }
  }

  return result;
}

function sourceFiles(dir) {
  return collectFiles(dir, (path) => /\.(?:[cm]?[jt]sx?)$/.test(path));
}

function markdownFiles(dir) {
  return collectFiles(dir, (path) => /\.md$/.test(path));
}

function extractImportSpecifiers(source) {
  const specifiers = [];
  const patterns = [
    /\bimport\s+(?:type\s+)?(?:[^'"]+\s+from\s+)?["']([^"']+)["']/g,
    /\bexport\s+(?:type\s+)?[^'"]+\s+from\s+["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(source)) !== null) {
      specifiers.push(match[1]);
    }
  }

  return specifiers;
}

function scriptIncludes(manifest, scriptName, token) {
  return typeof manifest.scripts?.[scriptName] === "string"
    ? manifest.scripts[scriptName].includes(token)
    : false;
}

function isPublicWorkspaceSpecifier(specifier) {
  const workspaceMatch = specifier.match(workspacePackagePattern);
  if (!workspaceMatch) {
    return true;
  }

  const packageName = `@webgl-engine/${workspaceMatch[1]}`;
  const subpath = workspaceMatch[2];

  if (!subpath) {
    return true;
  }

  const manifest = packageManifests.get(packageName);
  return Boolean(manifest?.exports?.[`./${subpath}`]);
}

const packageDirs = listChildDirs(join(workspaceRoot, "packages")).filter(
  (dir) => existsSync(join(dir, "package.json")),
);
const appDirs = listChildDirs(join(workspaceRoot, "apps")).filter((dir) =>
  existsSync(join(dir, "package.json")),
);

const packageManifests = new Map();

for (const dir of packageDirs) {
  const manifest = readJson(join(dir, "package.json"));
  packageManifests.set(manifest.name, manifest);
}

for (const dir of packageDirs) {
  const rel = relative(workspaceRoot, dir);
  const manifest = readJson(join(dir, "package.json"));
  const expectedName = `@webgl-engine/${rel.split("/").at(-1)}`;

  if (manifest.name !== expectedName) {
    fail(`${rel}/package.json name must be ${expectedName}.`);
  }

  if (!manifest.exports?.["."]) {
    fail(`${rel}/package.json must expose a package root export.`);
  }

  for (const exportedPath of Object.keys(manifest.exports ?? {})) {
    if (/src|internal|\.\./.test(exportedPath)) {
      fail(`${rel}/package.json exports unsafe path ${exportedPath}.`);
    }
  }

  for (const script of ["build", "test", "typecheck", "lint"]) {
    if (!manifest.scripts?.[script]) {
      fail(`${rel}/package.json missing ${script} script.`);
    }
  }

  const dependencySets = [
    manifest.dependencies,
    manifest.peerDependencies,
    manifest.optionalDependencies,
  ];
  for (const dependencies of dependencySets) {
    for (const forbidden of ["next", "react", "react-dom"]) {
      if (dependencies?.[forbidden]) {
        fail(`${rel}/package.json package must not depend on ${forbidden}.`);
      }
    }
  }

  for (const file of sourceFiles(dir)) {
    const source = readFileSync(file, "utf8");
    const fileRel = relative(workspaceRoot, file);

    for (const specifier of extractImportSpecifiers(source)) {
      if (/^(?:next|react|react-dom)(?:\/|$)/.test(specifier)) {
        fail(`${fileRel} imports app framework dependency ${specifier}.`);
      }

      if (specifier.includes("/apps/") || specifier.startsWith("apps/")) {
        fail(`${fileRel} imports app code via ${specifier}.`);
      }

      if (!isPublicWorkspaceSpecifier(specifier)) {
        fail(`${fileRel} imports unexported workspace path ${specifier}.`);
      }
    }
  }
}

const lessonDir = join(workspaceRoot, "docs/course");
const lessonFiles = existsSync(lessonDir)
  ? readdirSync(lessonDir).filter((entry) =>
      /^lesson-\d{2}-.+\.md$/.test(entry),
    )
  : [];
const roadmap = existsSync(join(lessonDir, "lesson-roadmap.md"))
  ? readFileSync(join(lessonDir, "lesson-roadmap.md"), "utf8")
  : "";

for (const dir of appDirs) {
  const rel = relative(workspaceRoot, dir);
  const manifest = readJson(join(dir, "package.json"));

  for (const script of ["test", "typecheck", "lint"]) {
    if (!manifest.scripts?.[script]) {
      fail(`${rel}/package.json missing ${script} script.`);
    }
  }

  const smokePath = join(dir, "scripts/smoke.mjs");
  if (!existsSync(smokePath)) {
    fail(`${rel} missing scripts/smoke.mjs.`);
  } else if (!scriptIncludes(manifest, "test", "smoke.mjs")) {
    fail(`${rel}/package.json test script must run scripts/smoke.mjs.`);
  }

  for (const file of sourceFiles(dir)) {
    const source = readFileSync(file, "utf8");
    const fileRel = relative(workspaceRoot, file);

    for (const specifier of extractImportSpecifiers(source)) {
      if (!isPublicWorkspaceSpecifier(specifier)) {
        fail(`${fileRel} imports unexported workspace path ${specifier}.`);
      }
    }
  }

  const phase = rel.split("/").at(-1)?.match(demoPhasePattern)?.[1];
  if (phase) {
    const matchingLesson = lessonFiles.find((file) =>
      file.startsWith(`lesson-${phase}-`),
    );

    if (!matchingLesson) {
      fail(`${rel} requires docs/course/lesson-${phase}-*.md.`);
    } else if (!roadmap.includes(matchingLesson)) {
      fail(`docs/course/lesson-roadmap.md must link ${matchingLesson}.`);
    }
  }
}

for (const file of markdownFiles(join(workspaceRoot, "docs/course"))) {
  const fileRel = relative(workspaceRoot, file);
  const source = readFileSync(file, "utf8");

  for (const specifier of extractImportSpecifiers(source)) {
    if (!isPublicWorkspaceSpecifier(specifier)) {
      fail(`${fileRel} documents unexported workspace path ${specifier}.`);
    }
  }
}

if (errors.length > 0) {
  console.error("FAIL course boundary verification:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(
  [
    "PASS course boundary verification:",
    `${packageDirs.length} packages checked`,
    `${appDirs.length} apps checked`,
    "public imports enforced",
    "package/app dependency direction enforced",
    "demo lesson presence enforced",
  ].join(" "),
);
