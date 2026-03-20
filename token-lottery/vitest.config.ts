import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["anchor/tests/**/*.spec.ts"],
    globals: false,
    testTimeout: 30000, // Bankrun tests may need more time
    dir: "./anchor",
  },
});
