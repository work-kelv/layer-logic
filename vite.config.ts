import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative asset URLs so the build works at any path, e.g. https://<user>.github.io/layer-logic/
  base: "./",
  plugins: [react()],
  server: {
    // tagger/rules.json and tagger/fixtures live outside src/
    fs: { allow: ["."] },
  },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
