import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    "@webgl-engine/engine",
    "@webgl-engine/scene",
    "@webgl-engine/render-webgl",
  ],
  turbopack: {
    root: resolve(appDir, "../.."),
  },
};

export default nextConfig;
