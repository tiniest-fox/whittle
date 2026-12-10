/** A throwaway TypeScript project on disk, and a config over it. */
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import type { Config } from "../src/index.ts"

const tsconfig = {
  compilerOptions: {
    strict: true,
    exactOptionalPropertyTypes: true,
    target: "ES2022",
    module: "preserve",
    moduleResolution: "bundler",
    allowImportingTsExtensions: true,
    noEmit: true,
    types: [],
  },
}

/** Write `files`, paths relative to a new folder, and a config that mutates under `src/`. */
export const fixture = (
  files: Readonly<Record<string, string>>,
  config: Partial<Config> = {},
): Config => {
  const root = mkdtempSync(join(tmpdir(), "whittle-"))
  const all: Record<string, string> = {
    "tsconfig.json": JSON.stringify(tsconfig),
    "package.json": JSON.stringify({
      name: "fixture",
      type: "module",
      imports: { "#/*": "./src/*" },
    }),
    ...files,
  }
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return {
    root,
    tsconfig: "tsconfig.json",
    include: ["src/**/*.ts", "test/**/*.ts"],
    tests: ["test/**"],
    ...config,
  }
}
