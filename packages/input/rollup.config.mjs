import typescript from "@rollup/plugin-typescript";
import dts from "rollup-plugin-dts";

const external = [/^@webgl-engine\//];

export default [
  {
    input: "src/index.ts",
    external,
    output: {
      file: "dist/index.js",
      format: "esm",
      sourcemap: true,
    },
    plugins: [typescript({ tsconfig: "./tsconfig.build.json" })],
  },
  {
    input: "src/index.ts",
    external,
    output: {
      file: "dist/index.d.ts",
      format: "esm",
    },
    plugins: [dts()],
  },
];
