/**
 * Checking a mutation, in this thread or in workers: the second module, beside `src/run.ts`,
 * that wires the layers together.
 *
 * `createCheck` judges one mutation of a program with its edit applied. A file's baseline, its
 * errors and dead branches in the unmutated program, is worked out only when the verdict depends
 * on it: a file with no error after the edit needs none, and dead branches are read only for a
 * survivor. Each baseline is taken with no edit applied, once per program.
 *
 * `startWorkers` runs the same check in worker threads, each over a program of its own, built
 * from plain `ProgramOptions`. A mutation goes whole to one worker, in the order it is handed
 * over, and comes back as a `Verdict`. Loaded as a worker, this module is that worker.
 */
import { matchesGlob, relative } from "node:path"
import { parentPort, Worker, workerData } from "node:worker_threads"
import { judge } from "./judge/verdict.ts"
import type { Mutation } from "./model/mutation.ts"
import type { DeadBranch, Diagnostic, Verdict } from "./model/verdict.ts"
import { deadBranchesIn } from "./program/dead-branches.ts"
import { diagnosticsOf } from "./program/diagnostics.ts"
import { withEdit } from "./program/edit.ts"
import { createProject, type ProgramOptions } from "./program/project.ts"

type Project = ReturnType<typeof createProject>

/** What a worker needs to check mutations as the run that started it would. */
export type CheckOptions = {
  readonly program: ProgramOptions
  /** Globs of the test files, relative to `program.root`. */
  readonly tests: ReadonlyArray<string>
}

/** Whether a file, an absolute path, is a test. */
export const testsOf =
  (root: string, tests: ReadonlyArray<string>): ((file: string) => boolean) =>
  (file) =>
    tests.some((glob) => matchesGlob(relative(root, file), glob))

/** Thrown out of the judge when it needs a file's baseline that is not known yet. */
class NeedsBaseline {
  readonly file: string
  constructor(file: string) {
    this.file = file
  }
}

/** One file's results in a program, each worked out the first time it is asked for. */
const memo = <T>(known: Map<string, T>, file: string, work: () => T): T => {
  const found = known.get(file) ?? work()
  known.set(file, found)
  return found
}

/**
 * Judge mutations of `project`, one at a time. A baseline the judge needs and lacks stops it;
 * the edit is taken off, the baseline worked out, and the judge run again, with the errors it
 * already read after the edit kept.
 */
export const createCheck = (
  project: Project,
  isTest: (file: string) => boolean,
): ((mutation: Mutation) => Verdict) => {
  const errorsBefore = new Map<string, ReadonlyArray<Diagnostic>>()
  const deadBefore = new Map<string, ReadonlyArray<DeadBranch>>()
  return (mutation) => {
    const errorsAfter = new Map<string, ReadonlyArray<Diagnostic>>()
    const deadAfter = new Map<string, ReadonlyArray<DeadBranch>>()
    for (;;) {
      // Dead branches are all read at once, so every missing baseline is gathered in one pass.
      const missingDead = new Set<string>()
      let verdict: Verdict
      try {
        verdict = withEdit(project, mutation.file, mutation.edit, () =>
          judge(mutation, {
            isTest,
            errors: (file) => {
              const after = memo(errorsAfter, file, () => diagnosticsOf(project, file))
              const before = errorsBefore.get(file)
              if (before === undefined && after.length > 0) {
                throw new NeedsBaseline(file)
              }
              return { before: before ?? [], after }
            },
            deadBranches: (file) => {
              const after = memo(deadAfter, file, () => deadBranchesIn(project, file))
              const before = deadBefore.get(file)
              if (before === undefined && after.length > 0) {
                missingDead.add(file)
              }
              return { before: before ?? after, after }
            },
          }),
        )
      } catch (error) {
        if (!(error instanceof NeedsBaseline)) {
          throw error
        }
        memo(errorsBefore, error.file, () => diagnosticsOf(project, error.file))
        continue
      }
      if (missingDead.size === 0) {
        return verdict
      }
      for (const file of missingDead) {
        memo(deadBefore, file, () => deadBranchesIn(project, file))
      }
    }
  }
}

/** A request to a worker, and its answer. */
type Request = { readonly index: number; readonly mutation: Mutation }
type Answer =
  | { readonly index: number; readonly verdict: Verdict }
  | { readonly index: number; readonly error: string }

/** Workers checking mutations; `close` stops them, and must be called whatever happens. */
export type Workers = {
  readonly check: (mutation: Mutation) => Promise<Verdict>
  readonly close: () => Promise<void>
}

/** Marks the data a worker is started with, so only a worker this module starts acts on it. */
const marker = "whittle-check-worker"

/**
 * `count` workers, each building its program as soon as it starts. Mutations wait in the order
 * they are handed over, and each goes to the next worker free.
 */
export const startWorkers = (count: number, options: CheckOptions): Workers => {
  const waiting: Array<Request> = []
  const pending = new Map<
    number,
    { readonly resolve: (verdict: Verdict) => void; readonly reject: (error: Error) => void }
  >()
  const idle: Array<Worker> = []
  let failed: Error | undefined
  let next = 0
  const fail = (error: Error): void => {
    failed ??= error
    for (const { reject } of pending.values()) {
      reject(failed)
    }
    pending.clear()
  }
  const dispatch = (): void => {
    for (let worker = idle.pop(); worker !== undefined; worker = idle.pop()) {
      const request = waiting.shift()
      if (request === undefined) {
        idle.push(worker)
        return
      }
      // No transfer list: a mutation is copied, as plain data.
      worker.postMessage(request, [])
    }
  }
  const workers = Array.from({ length: count }, () => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { marker, options } })
    worker.on("message", (answer: Answer) => {
      const waiter = pending.get(answer.index)
      pending.delete(answer.index)
      if ("error" in answer) {
        waiter?.reject(new Error(answer.error))
      } else {
        waiter?.resolve(answer.verdict)
      }
      idle.push(worker)
      dispatch()
    })
    worker.on("error", fail)
    worker.on("exit", (code) => {
      if (pending.size > 0 || waiting.length > 0) {
        fail(new Error(`a check worker stopped with code ${code}`))
      }
    })
    idle.push(worker)
    return worker
  })
  return {
    check: (mutation) =>
      failed === undefined
        ? new Promise((resolve, reject) => {
            const index = next
            next += 1
            pending.set(index, { resolve, reject })
            waiting.push({ index, mutation })
            dispatch()
          })
        : Promise.reject(failed),
    close: async () => {
      waiting.length = 0
      pending.clear()
      await Promise.all(workers.map((worker) => worker.terminate()))
    },
  }
}

/** The worker: build the program, then answer each request in turn. */
const serve = (options: CheckOptions): void => {
  const port = parentPort
  if (port === null) {
    return
  }
  const project = createProject(options.program)
  const check = createCheck(project, testsOf(options.program.root, options.tests))
  port.on("message", ({ index, mutation }: Request) => {
    let answer: Answer
    try {
      answer = { index, verdict: check(mutation) }
    } catch (error) {
      answer = { index, error: error instanceof Error ? error.message : String(error) }
    }
    port.postMessage(answer)
  })
}

/** Whether a worker's start-up data is what `startWorkers` hands it. */
const isStart = (
  data: unknown,
): data is { readonly marker: string; readonly options: CheckOptions } =>
  typeof data === "object" &&
  data !== null &&
  "marker" in data &&
  data.marker === marker &&
  "options" in data

const started: unknown = workerData
if (isStart(started)) {
  serve(started.options)
}
