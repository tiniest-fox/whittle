import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Each test builds a ts-morph program and type-checks it once per mutation.
    testTimeout: 60_000,
  },
})
