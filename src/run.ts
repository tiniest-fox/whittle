/**
 * One run, and the module that wires the layers together: find what the change touched,
 * generate its mutations, take each verdict from the cache or by checking it, and hand back
 * every result in the order the mutations were generated. It never decides pass or fail.
 *
 * A mutation's cache key needs only its file's reverse import closure, so the cache is read
 * before any reference search, and a hit skips it. A miss has its reach worked out, then is
 * checked here or, when there are enough of them, in workers (`src/check-worker.ts`).
 */
import { availableParallelism, freemem } from "node:os"
import { resolve } from "node:path"
import { createCheck, startWorkers, testsOf } from "./check-worker.ts"
import { digestOf, keyOf } from "./judge/cache-key.ts"
import { openCache } from "./io/cache.ts"
import { changedSince, findBase } from "./io/changed.ts"
import type { Config } from "./io/config.ts"
import type { Changed, Scope } from "./model/change.ts"
import type { Mutation } from "./model/mutation.ts"
import { relativeMutation, relativePath, relativeVerdict } from "./model/paths.ts"
import type { Result } from "./model/result.ts"
import type { Verdict } from "./model/verdict.ts"
import { generate, withReach } from "./mutations/generate.ts"
import { textOf } from "./program/edit.ts"
import { createImports } from "./program/imports.ts"
import { createProject } from "./program/project.ts"
import { createReach } from "./program/references.ts"

export type RunOptions = {
  readonly scope: Scope
  readonly cache: boolean
  /**
   * How many workers may check mutations at once; 1 checks them all in this thread. By default,
   * as many as there are cores, fewer when free memory cannot hold a program for each.
   */
  readonly jobs?: number
  /** Called once per mutation as its verdict is known, for progress. */
  readonly onResult?: (result: Result, done: number, total: number) => void
}

/**
 * Fewer mutations to check than this and the run checks them itself: a worker first parses the
 * whole program, which costs more than a few checks.
 */
const workersFrom = 32

/** A rough ceiling on one worker's memory: a fixed part and a part per byte of program text. */
const workerBytes = (programBytes: number): number => 200 * 2 ** 20 + 400 * programBytes

/** The workers a run may start by default: one per core, fewer when memory is short. */
const defaultJobs = (programBytes: number): number =>
  Math.max(1, Math.min(availableParallelism(), Math.floor(freemem() / workerBytes(programBytes))))

export const run = async (
  config: Config,
  options: RunOptions,
): Promise<{ readonly base?: string; readonly results: ReadonlyArray<Result> }> => {
  const project = createProject(config)
  const isTest = testsOf(config.root, config.tests)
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
  const generated = [...changed].flatMap(([file, lines]) => {
    const sourceFile = project.getSourceFile(file)
    return sourceFile === undefined || isTest(file) || sourceFile.isDeclarationFile()
      ? []
      : generate(project, sourceFile, lines, {
          errorChannels: config.errorChannels ?? [],
          plugins: config.plugins ?? [],
        }).map((mutation) => ({ file: sourceFile.getFilePath(), mutation }))
  })
  const cache = openCache(
    options.cache ? resolve(config.root, config.cache ?? ".whittle/cache.json") : undefined,
  )
  const imports = createImports(project)
  const digests = new Map<string, string>()
  const digest = (file: string): string => {
    const found =
      digests.get(file) ??
      digestOf(
        imports(file).map((path) => ({
          path: relativePath(config.root, path),
          text: textOf(project, path),
        })),
      )
    digests.set(file, found)
    return found
  }

  const results: Array<Result | undefined> = Array.from({ length: generated.length })
  let done = 0
  const record = (index: number, result: Result): void => {
    results[index] = result
    done += 1
    options.onResult?.(result, done, generated.length)
  }

  // Every mutation's key, and the verdicts the cache already holds, before any reference search.
  const misses: Array<{ readonly index: number; readonly key: string }> = []
  for (const [index, { file, mutation }] of generated.entries()) {
    const { references: _references, ...plain } = mutation
    const reported = relativeMutation(config.root, { ...plain, file, affects: [] })
    const key = keyOf(reported, digest(file))
    const known = cache.get(key)
    if (known === undefined) {
      misses.push({ index, key })
    } else {
      record(index, {
        mutation: { ...reported, affects: known.affects },
        verdict: known.verdict,
        cached: true,
      })
    }
  }

  const reach = createReach()
  const reached = (index: number): Mutation => {
    const { file, mutation } = generated[index] ?? { file: "", mutation: undefined }
    if (mutation === undefined) {
      throw new Error(`no mutation ${index}`)
    }
    return withReach(file, mutation, reach)
  }
  const checked = (index: number, key: string, mutation: Mutation, verdict: Verdict): void => {
    const reported = relativeMutation(config.root, mutation)
    const relative = relativeVerdict(config.root, verdict)
    cache.set(key, { verdict: relative, affects: reported.affects })
    record(index, { mutation: reported, verdict: relative, cached: false })
  }

  const programBytes = project
    .getSourceFiles()
    .reduce((total, sourceFile) => total + sourceFile.getFullText().length, 0)
  const jobs = Math.min(options.jobs ?? defaultJobs(programBytes), misses.length)
  if (jobs > 1 && misses.length >= workersFrom) {
    // The workers parse their programs while this thread searches references; this thread
    // never edits its program, so its nodes stay valid throughout.
    const workers = startWorkers(jobs, {
      program: {
        root: config.root,
        tsconfig: config.tsconfig,
        include: config.include,
        ...(config.compilerOptions === undefined
          ? {}
          : { compilerOptions: config.compilerOptions }),
      },
      tests: config.tests,
    })
    let failure: unknown
    try {
      const all: Array<Promise<void>> = []
      // One search at a time, letting answers in between, so a worker that finishes is handed
      // its next mutation while the searches go on.
      await new Promise<void>((searched) => {
        const search = (position: number): void => {
          const miss = misses[position]
          if (miss === undefined || failure !== undefined) {
            searched()
            return
          }
          const { index, key } = miss
          let mutation: Mutation
          try {
            mutation = reached(index)
          } catch (error) {
            failure ??= error
            searched()
            return
          }
          all.push(
            workers.check(mutation).then(
              (verdict) => checked(index, key, mutation, verdict),
              (error: unknown) => {
                failure ??= error
              },
            ),
          )
          setImmediate(() => search(position + 1))
        }
        search(0)
      })
      await Promise.all(all)
      if (failure !== undefined) {
        throw failure
      }
    } finally {
      await workers.close()
    }
  } else {
    // Every search runs before the first edit: an edit replaces its file's nodes.
    const mutations = misses.map(({ index }) => reached(index))
    const check = createCheck(project, isTest)
    for (const [position, { index, key }] of misses.entries()) {
      const mutation = mutations[position]
      if (mutation !== undefined) {
        checked(index, key, mutation, check(mutation))
      }
    }
  }
  cache.save()
  const all = results.filter((result) => result !== undefined)
  return base === undefined ? { results: all } : { base, results: all }
}
