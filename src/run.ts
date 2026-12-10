/**
 * One run, and the only module that wires the layers together: find what the change touched,
 * generate its mutations, take each verdict from the cache or by checking it, and hand back
 * every result. It never decides pass or fail.
 */
import { matchesGlob, relative, resolve } from "node:path"
import { judge } from "./judge/verdict.ts"
import { keyOf } from "./judge/cache-key.ts"
import { openCache } from "./io/cache.ts"
import { changedSince, findBase } from "./io/changed.ts"
import type { Config } from "./io/config.ts"
import type { Changed, Scope } from "./model/change.ts"
import type { Mutation } from "./model/mutation.ts"
import { relativeMutation, relativeVerdict } from "./model/paths.ts"
import type { Result } from "./model/result.ts"
import type { Verdict } from "./model/verdict.ts"
import { generate, withReach } from "./mutations/generate.ts"
import { deadBranchesIn } from "./program/dead-branches.ts"
import { createBaseline, diagnosticsOf } from "./program/diagnostics.ts"
import { textOf, withEdit } from "./program/edit.ts"
import { createProject } from "./program/project.ts"
import { createReach, referencingFiles } from "./program/references.ts"

export type RunOptions = {
  readonly scope: Scope
  readonly cache: boolean
  /** Called once per mutation as it is judged, for progress. */
  readonly onResult?: (result: Result, done: number, total: number) => void
}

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
  const reach = createReach()
  const mutations = [...changed].flatMap(([file, lines]) => {
    const sourceFile = project.getSourceFile(file)
    return sourceFile === undefined || isTest(file) || sourceFile.isDeclarationFile()
      ? []
      : generate(project, sourceFile, lines, {
          errorChannels: config.errorChannels ?? [],
          plugins: config.plugins ?? [],
          referencingFiles,
        }).map((mutation) => withReach(sourceFile.getFilePath(), mutation, reach))
  })
  const cache = openCache(
    options.cache ? resolve(config.root, config.cache ?? ".whittle/cache.json") : undefined,
  )
  const baseline = createBaseline(project)
  /** Judge a mutation against the baseline, taken before its edit is applied. */
  const check = (mutation: Mutation): Verdict => {
    for (const file of mutation.affects) {
      baseline(file)
    }
    return withEdit(project, mutation.file, mutation.edit, () =>
      judge(mutation, {
        isTest,
        errors: (file) => ({ before: baseline(file).errors, after: diagnosticsOf(project, file) }),
        deadBranches: (file) => ({
          before: baseline(file).dead,
          after: deadBranchesIn(project, file),
        }),
      }),
    )
  }
  const results: Array<Result> = []
  for (const mutation of mutations) {
    const reported = relativeMutation(config.root, mutation)
    const key = keyOf(
      reported,
      mutation.affects.map((file) => textOf(project, file)),
    )
    const known = cache.get(key)
    const verdict = known ?? relativeVerdict(config.root, check(mutation))
    if (known === undefined) {
      cache.set(key, verdict)
    }
    const result: Result = {
      mutation: { ...reported, affects: reported.affects.length },
      verdict,
      cached: known !== undefined,
    }
    results.push(result)
    options.onResult?.(result, results.length, mutations.length)
  }
  cache.save()
  return base === undefined ? { results } : { base, results }
}
