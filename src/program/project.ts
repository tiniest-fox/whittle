/**
 * One ts-morph program over every file the config includes, whatever package it is in.
 *
 * A package's own subpath imports, `"imports": { "#/*": "./src/*" }`, are resolved here from
 * the nearest `package.json`: TypeScript's own resolution refuses a key starting with `#/` in
 * some versions. Everything else is resolved as the compiler options say.
 */
import { existsSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { Project, ts } from "ts-morph"

/** The entries of an `imports` map whose target is a plain string; conditions are left out. */
const stringsOf = (value: unknown): Readonly<Record<string, string>> =>
  typeof value === "object" && value !== null
    ? Object.fromEntries(
        Object.entries(value).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    : {}

const packageImports = new Map<string, Readonly<Record<string, string>> | undefined>()

/** The directory of the `package.json` nearest a file, with its `imports` map. */
const nearestImports = (
  file: string,
):
  | { readonly directory: string; readonly imports: Readonly<Record<string, string>> }
  | undefined => {
  for (let directory = dirname(file); ; directory = dirname(directory)) {
    const manifest = join(directory, "package.json")
    if (!packageImports.has(manifest)) {
      const parsed: unknown = existsSync(manifest)
        ? JSON.parse(readFileSync(manifest, "utf8"))
        : undefined
      const imports =
        typeof parsed === "object" && parsed !== null && "imports" in parsed
          ? stringsOf(parsed.imports)
          : undefined
      packageImports.set(manifest, existsSync(manifest) ? (imports ?? {}) : undefined)
    }
    const imports = packageImports.get(manifest)
    if (imports !== undefined) {
      return { directory, imports }
    }
    if (dirname(directory) === directory) {
      return undefined
    }
  }
}

/** Resolve `#/x` through the nearest `package.json`'s `imports`, with one `*` per pattern. */
export const resolveSubpathImport = (
  specifier: string,
  containingFile: string,
): string | undefined => {
  if (!specifier.startsWith("#")) {
    return undefined
  }
  const found = nearestImports(containingFile)
  if (found === undefined) {
    return undefined
  }
  for (const [key, target] of Object.entries(found.imports)) {
    const star = key.indexOf("*")
    if (star === -1 ? key !== specifier : !specifier.startsWith(key.slice(0, star))) {
      continue
    }
    const matched =
      star === -1 ? "" : specifier.slice(star, specifier.length - (key.length - star - 1))
    const path = resolve(found.directory, target.replace("*", matched))
    if (existsSync(path)) {
      return path
    }
  }
  return undefined
}

const extensionOf = (path: string): ts.Extension =>
  path.endsWith(".tsx")
    ? ts.Extension.Tsx
    : path.endsWith(".d.ts")
      ? ts.Extension.Dts
      : path.endsWith(".js")
        ? ts.Extension.Js
        : ts.Extension.Ts

/** What the program is built from: a config's root, tsconfig, compiler options and files. */
export type ProgramOptions = {
  /** An absolute path; the others are relative to it. */
  readonly root: string
  readonly tsconfig: string
  readonly compilerOptions?: Readonly<Record<string, unknown>>
  readonly include: ReadonlyArray<string>
}

export const createProject = (config: ProgramOptions): Project => {
  const project = new Project({
    tsConfigFilePath: resolve(config.root, config.tsconfig),
    skipAddingFilesFromTsConfig: true,
    resolutionHost: (host, getCompilerOptions) => ({
      resolveModuleNames: (names, containingFile) =>
        names.map((name) => {
          const local = resolveSubpathImport(name, containingFile)
          if (local !== undefined) {
            return {
              resolvedFileName: local,
              extension: extensionOf(local),
              isExternalLibraryImport: false,
            }
          }
          return ts.resolveModuleName(name, containingFile, getCompilerOptions(), host)
            .resolvedModule
        }),
    }),
  })
  if (config.compilerOptions !== undefined) {
    const converted = ts.convertCompilerOptionsFromJson(config.compilerOptions, config.root)
    project.compilerOptions.set(converted.options)
  }
  project.addSourceFilesAtPaths(config.include.map((glob) => resolve(config.root, glob)))
  return project
}
