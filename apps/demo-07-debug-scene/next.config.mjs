import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    "@webgl-engine/assets",
    "@webgl-engine/devtools",
    "@webgl-engine/input",
  ],
  turbopack: {
    root: resolve(appDir, "../.."),
  },
};

export default nextConfig;
