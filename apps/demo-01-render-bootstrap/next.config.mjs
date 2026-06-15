/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@webgl-engine/render-webgl"],
  turbopack: {
    root: workspaceRoot,
  },
};

export default nextConfig;
