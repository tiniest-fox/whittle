/**
 * A project's settings, in a TypeScript module that exports them as `config` or as its default.
 * Its `root` is relative to the module's own folder and defaults to it.
 */
import { existsSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import type { Config } from "./types.ts"

/** What a config module exports: a `Config` whose `root` may be left out or relative. */
export type UserConfig = Omit<Config, "root"> & { readonly root?: string }

/** Type a config module's export; it returns what it is given. */
export const defineConfig = (config: UserConfig): UserConfig => config

const isConfig = (value: unknown): value is UserConfig =>
  typeof value === "object" &&
  value !== null &&
  "tsconfig" in value &&
  typeof value.tsconfig === "string" &&
  "include" in value &&
  Array.isArray(value.include) &&
  "tests" in value &&
  Array.isArray(value.tests)

export const loadConfig = async (path: string): Promise<Config> => {
  const absolute = resolve(path)
  if (!existsSync(absolute)) {
    throw new Error(`no config at ${absolute}`)
  }
  const module: Record<string, unknown> = await import(pathToFileURL(absolute).href)
  const exported = module["config"] ?? module["default"]
  if (!isConfig(exported)) {
    throw new Error(`${path} exports no config: it needs \`tsconfig\`, \`include\` and \`tests\``)
  }
  return { ...exported, root: resolve(dirname(absolute), exported.root ?? ".") }
}
