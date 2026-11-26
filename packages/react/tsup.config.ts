import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  sourcemap: true,
  target: "es2020",
  external: ["react", "@repliva/widget"],
  // Keeps the component usable from React Server Components (Next.js App
  // Router layouts): the whole bundle is a client module.
  banner: { js: '"use client";' },
});
