/**
 * The corpus as whittle runs it: its config, and the files it mutates. The hand-written
 * packages are the change; the generated `feature-NN` packages are only read and checked, as
 * the rest of a host's workspace is.
 */
import { readdirSync } from "node:fs"
import { join } from "node:path"
import { type Config, loadConfig, type Scope } from "../src/index.ts"

/** The packages written by hand, whose declarations are mutated. */
export const handWritten = ["core", "catalog", "orders", "shipping", "billing", "api"] as const

export const corpusConfig = (): Promise<Config> =>
  loadConfig(join(import.meta.dirname, "whittle.config.ts"))

/** Every source file of the hand-written packages, absolute paths, sorted. */
export const corpusScope = (config: Config): Scope => ({
  type: "files",
  files: handWritten.flatMap((name) => {
    const source = join(config.root, "packages", name, "src")
    return readdirSync(source)
      .filter((file) => file.endsWith(".ts"))
      .toSorted()
      .map((file) => join(source, file))
  }),
})
