/**
 * Who complained about one mutation, worked out from the errors and dead branches of the files
 * it can affect, before and after its edit. An error counts only when it is new: the unmutated
 * program's own errors in a file are its baseline, so a file the shared program reads with the
 * wrong options still works.
 *
 * It reads the program only through the `Probe` it is handed, while the edit is applied.
 */
import type { Mutation } from "../model/mutation.ts"
import type { Broken, DeadBranch, Diagnostic, FieldUse, Verdict } from "../model/verdict.ts"

/** `Property 'x' does not exist on type`, with and without a suggestion. */
const readCodes = new Set([2339, 2551])
/** `Object literal may only specify known properties`, with and without a suggestion. */
const writtenCodes = new Set([2353, 2561])

/** One file's errors or dead branches, in the unmutated program and with the edit applied. */
type BeforeAfter<T> = { readonly before: ReadonlyArray<T>; readonly after: ReadonlyArray<T> }

/** How the judge reads the program, each file asked for only when it needs it. */
export type Probe = {
  readonly isTest: (file: string) => boolean
  readonly errors: (file: string) => BeforeAfter<Diagnostic>
  readonly deadBranches: (file: string) => BeforeAfter<DeadBranch>
}

/** What is in `after` and not in `before`, as a multiset keyed by `key`. */
const added = <T>(
  before: ReadonlyArray<T>,
  after: ReadonlyArray<T>,
  key: (item: T) => string,
): Array<T> => {
  const counts = new Map<string, number>()
  for (const item of before) {
    counts.set(key(item), (counts.get(key(item)) ?? 0) + 1)
  }
  return after.filter((item) => {
    const left = counts.get(key(item)) ?? 0
    counts.set(key(item), left - 1)
    return left <= 0
  })
}

const strip = ({ start: _start, ...error }: Diagnostic): Broken => error

const errorKey = (diagnostic: Diagnostic): string =>
  `${diagnostic.file}\0${diagnostic.code}\0${diagnostic.message}`
const deadKey = (dead: DeadBranch): string => `${dead.file}\0${dead.reason}\0${dead.text}`

const fieldUseOf = (broken: ReadonlyArray<Broken>): FieldUse =>
  broken.some((error) => readCodes.has(error.code))
    ? "read"
    : broken.every((error) => writtenCodes.has(error.code))
      ? "written-only"
      : "other"

export const judge = (mutation: Mutation, probe: Probe): Verdict => {
  const { isTest } = probe
  const { start, end, text } = mutation.edit
  const delta = text.length - (end - start)
  const own = mutation.own
  const inOwn = (error: Diagnostic): boolean =>
    own !== undefined &&
    error.file === mutation.file &&
    own.start <= error.start &&
    error.start <= own.end + delta
  // Source files first, so a narrowing a source file breaks stops at the first one: the
  // verdict is settled. A removed field stops at the first source file that reads it, and is
  // otherwise checked everywhere, to tell a read from a write.
  const ordered = mutation.affects.toSorted((a, b) => Number(isTest(a)) - Number(isTest(b)))
  const errors: Array<Diagnostic> = []
  for (const [index, file] of ordered.entries()) {
    const { before, after } = probe.errors(file)
    const found = added(before, after, errorKey)
    errors.push(...found)
    const settled =
      !isTest(file) &&
      found.some((error) => !inOwn(error) && (!mutation.removesField || readCodes.has(error.code)))
    if (settled && index < ordered.length - 1) {
      break
    }
  }
  const callers = errors.filter((error) => !inOwn(error))
  if (callers.length > 0) {
    const outcome = callers.some((error) => !isTest(error.file))
      ? "breaks-in-src"
      : "breaks-only-in-tests"
    const broken = callers.map(strip)
    return mutation.removesField
      ? { outcome, broken, deadBranches: [], fieldUse: fieldUseOf(broken) }
      : { outcome, broken, deadBranches: [] }
  }
  const dead = mutation.affects.map(probe.deadBranches)
  const fromBody = errors.filter(inOwn).map(
    (error): DeadBranch => ({
      file: error.file,
      line: error.line,
      text: error.message,
      reason: `the function's own body no longer compiles (TS${error.code})`,
    }),
  )
  return {
    outcome: "survives",
    broken: [],
    deadBranches: [
      ...fromBody,
      ...added(
        dead.flatMap((file) => file.before),
        dead.flatMap((file) => file.after),
        deadKey,
      ),
    ],
  }
}
