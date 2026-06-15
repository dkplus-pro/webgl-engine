import dts from "rollup-plugin-dts";

export default [
  {
    input: "dist/esm/index.js",
    output: {
      file: "dist/index.js",
      format: "esm",
      sourcemap: true,
    },
  },
  {
    input: "dist/types/index.d.ts",
    output: {
      file: "dist/index.d.ts",
      format: "esm",
    },
    plugins: [dts()],
  },
];
