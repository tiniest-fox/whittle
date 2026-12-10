/**
 * Apply one mutation, type-check the files it can affect, put the file back, and say who
 * complained. An error counts only when it is new: the unmutated program's own errors in a file
 * are its baseline, so a file the shared program reads with the wrong options still works.
 */
import { ts, type Project } from "ts-morph"
import { type DeadBranch, deadBranches } from "./dead-branches.ts"
import type { Mutation } from "./types.ts"

/**
 * - `breaks-in-src`: a source file outside the narrowed function breaks; something sends the case.
 * - `breaks-only-in-tests`: only tests break; nothing but a test sends it.
 * - `survives`: nothing outside the function breaks; the type is wider than anything uses. Its
 *   `deadBranches` are the checks the narrowing showed can never be true, and errors in the
 *   function's own body, which handled a case no caller sends.
 */
export type Outcome = "breaks-in-src" | "breaks-only-in-tests" | "survives"

/** For a removed field: read somewhere, only ever written, or broken some other way. */
export type FieldUse = "read" | "written-only" | "other"

export type Broken = {
  readonly file: string
  readonly line: number
  readonly code: number
  readonly message: string
}

export type Verdict = {
  readonly outcome: Outcome
  readonly broken: ReadonlyArray<Broken>
  readonly deadBranches: ReadonlyArray<DeadBranch>
  readonly fieldUse?: FieldUse
}

/** `Property 'x' does not exist on type`, with and without a suggestion. */
const readCodes = new Set([2339, 2551])
/** `Object literal may only specify known properties`, with and without a suggestion. */
const writtenCodes = new Set([2353, 2561])

type Diagnostic = Broken & { readonly start: number }

const diagnosticsOf = (project: Project, file: string): Array<Diagnostic> => {
  const program = project.getProgram().compilerObject
  const sourceFile = program.getSourceFile(file)
  if (sourceFile === undefined) {
    return []
  }
  return [
    ...program.getSyntacticDiagnostics(sourceFile),
    ...program.getSemanticDiagnostics(sourceFile),
  ].map((diagnostic) => {
    const start = diagnostic.start ?? 0
    return {
      file,
      start,
      line: sourceFile.getLineAndCharacterOfPosition(start).line + 1,
      code: diagnostic.code,
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
    }
  })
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

/** Errors and dead branches of the unmutated program, per file, worked out once each. */
export type Baseline = Map<
  string,
  { readonly errors: Array<Diagnostic>; readonly dead: Array<DeadBranch> }
>

const baselineOf = (project: Project, baseline: Baseline, file: string) => {
  const known = baseline.get(file)
  if (known !== undefined) {
    return known
  }
  const sourceFile = project.getSourceFile(file)
  const found = {
    errors: diagnosticsOf(project, file),
    dead: sourceFile === undefined ? [] : deadBranches(sourceFile),
  }
  baseline.set(file, found)
  return found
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

export const check = (
  project: Project,
  mutation: Mutation,
  isTest: (file: string) => boolean,
  baseline: Baseline,
): Verdict => {
  const before = mutation.affects.map((file) => baselineOf(project, baseline, file))
  const sourceFile = project.getSourceFileOrThrow(mutation.file)
  const original = sourceFile.getFullText()
  const { start, end, text } = mutation.edit
  const delta = text.length - (end - start)
  sourceFile.replaceWithText(original.slice(0, start) + text + original.slice(end))
  try {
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
      const found = added(
        baselineOf(project, baseline, file).errors,
        diagnosticsOf(project, file),
        errorKey,
      )
      errors.push(...found)
      const settled =
        !isTest(file) &&
        found.some(
          (error) => !inOwn(error) && (!mutation.removesField || readCodes.has(error.code)),
        )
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
    const scanned = mutation.affects.flatMap((file) => {
      const mutated = project.getSourceFile(file)
      return mutated === undefined ? [] : deadBranches(mutated)
    })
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
          before.flatMap((file) => file.dead),
          scanned,
          deadKey,
        ),
      ],
    }
  } finally {
    sourceFile.replaceWithText(original)
  }
}
