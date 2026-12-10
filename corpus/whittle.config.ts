/** whittle's own corpus: a synthetic workspace it is run against, for its golden result. */
import { defineConfig } from "../src/index.ts"
import { requiredFields } from "./plugin.ts"

export const config = defineConfig({
  tsconfig: "tsconfig.json",
  include: ["packages/*/src/**/*.ts", "packages/*/test/**/*.ts"],
  tests: ["packages/*/test/**"],
  errorChannels: [{ type: "Result", argument: 1 }],
  plugins: [requiredFields],
})
