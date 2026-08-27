import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["worker/test-turso/**/*.test.ts"],
    testTimeout: 30_000,
  },
});
