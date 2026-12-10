/**
 * A project's settings, in a TypeScript module that exports them as `config` or as its default.
 * Its `root` is relative to the module's own folder and defaults to it.
 */
import { existsSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import type { ErrorChannel } from "../model/mutation.ts"
import type { Plugin } from "../mutations/plugin.ts"

export type Config = {
  /** The project root, an absolute path; globs and the cache are relative to it. */
  readonly root: string
  /** The tsconfig whose compiler options the program takes, relative to `root`. */
  readonly tsconfig: string
  /** Compiler options laid over the tsconfig's, as tsconfig JSON. */
  readonly compilerOptions?: Readonly<Record<string, unknown>>
  /** The files in the program, globs relative to `root`. */
  readonly include: ReadonlyArray<string>
  /** Files that are tests, globs relative to `root`. A test is checked but never mutated. */
  readonly tests: ReadonlyArray<string>
  readonly errorChannels?: ReadonlyArray<ErrorChannel>
  readonly plugins?: ReadonlyArray<Plugin>
  /** Where verdicts are cached, relative to `root`. */
  readonly cache?: string
  /** The branch a change is measured from, by merge-base; without it, origin/main, else main. */
  readonly base?: string
}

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
