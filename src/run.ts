/**
 * One run: find what the change touched, generate its mutations, take each verdict from the
 * cache or by checking it, and hand back every result. It never decides pass or fail.
 */
import { matchesGlob, relative, resolve } from "node:path"
import { keyOf, openCache } from "./cache.ts"
import { type Changed, changedSince, findBase } from "./changed.ts"
import { type Baseline, check, type Verdict } from "./check.ts"
import { generate } from "./mutations/generate.ts"
import { createProject } from "./project.ts"
import type { Config, Mutation } from "./types.ts"

/** Which declarations to mutate: those a change touched, whole files, or every file. */
export type Scope =
  | { readonly type: "change"; readonly base?: string }
  | { readonly type: "files"; readonly files: ReadonlyArray<string> }
  | { readonly type: "all" }

export type Result = {
  readonly mutation: Omit<Mutation, "affects" | "file"> & {
    readonly file: string
    readonly affects: number
  }
  readonly verdict: Verdict
  readonly cached: boolean
}

export type RunOptions = {
  readonly scope: Scope
  readonly cache: boolean
  /** Called once per mutation as it is judged, for progress. */
  readonly onResult?: (result: Result, done: number, total: number) => void
}

/** A verdict with every path made relative to the root, as it is cached and reported. */
const relativeVerdict = (root: string, verdict: Verdict): Verdict => ({
  ...verdict,
  broken: verdict.broken.map((error) => ({ ...error, file: relative(root, error.file) })),
  deadBranches: verdict.deadBranches.map((dead) => ({ ...dead, file: relative(root, dead.file) })),
})

export const run = (
  config: Config,
  options: RunOptions,
): { readonly base?: string; readonly results: ReadonlyArray<Result> } => {
  const project = createProject(config)
  const isTest = (file: string): boolean =>
    config.tests.some((glob) => matchesGlob(relative(config.root, file), glob))
  const { scope } = options
  const base =
    scope.type === "change"
      ? findBase(
          config.root,
          scope.base !== undefined
            ? [scope.base]
            : config.base !== undefined
              ? [config.base]
              : ["origin/main", "main"],
        )
      : undefined
  const changed: Changed =
    scope.type === "change" && base !== undefined
      ? changedSince(config.root, base)
      : new Map(
          (scope.type === "files"
            ? scope.files.map((file) => resolve(file))
            : project.getSourceFiles().map((file) => file.getFilePath())
          ).map((file) => [file, "all"] as const),
        )
  const mutations = [...changed].flatMap(([file, lines]) => {
    const sourceFile = project.getSourceFile(file)
    return sourceFile === undefined || isTest(file) || sourceFile.isDeclarationFile()
      ? []
      : generate(project, sourceFile, lines, {
          errorChannels: config.errorChannels ?? [],
          plugins: config.plugins ?? [],
        })
  })
  const cache = openCache(
    options.cache ? resolve(config.root, config.cache ?? ".whittle/cache.json") : undefined,
  )
  const baseline: Baseline = new Map()
  const results: Array<Result> = []
  for (const mutation of mutations) {
    const key = keyOf(project, config.root, mutation)
    const known = cache.get(key)
    const verdict =
      known ?? relativeVerdict(config.root, check(project, mutation, isTest, baseline))
    if (known === undefined) {
      cache.set(key, verdict)
    }
    const result: Result = {
      mutation: {
        ...mutation,
        file: relative(config.root, mutation.file),
        affects: mutation.affects.length,
      },
      verdict,
      cached: known !== undefined,
    }
    results.push(result)
    options.onResult?.(result, results.length, mutations.length)
  }
  cache.save()
  return base === undefined ? { results } : { base, results }
}
