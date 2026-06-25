import typescript from "@rollup/plugin-typescript";
import dts from "rollup-plugin-dts";

const input = "src/index.ts";

export default [
  {
    input,
    output: {
      file: "dist/index.js",
      format: "esm",
      sourcemap: true,
    },
    plugins: [
      typescript({
        tsconfig: "./tsconfig.build.json",
        declaration: true,
        declarationDir: "dist",
      }),
    ],
  },
  {
    input: "dist/index.d.ts",
    output: { file: "dist/index.d.ts", format: "esm" },
    plugins: [dts()],
  },
];
