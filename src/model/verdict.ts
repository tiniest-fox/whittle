/** What checking a mutation found: who complained, and the dead branches it exposed. */

/** Bumped whenever a verdict this version gives could differ from one the last gave. */
export const verdictFormat = 2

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

/** A type error as the program reports it: what breaks, and where in its file it starts. */
export type Diagnostic = Broken & { readonly start: number }

export type DeadBranch = {
  readonly file: string
  readonly line: number
  /** The condition, as written. */
  readonly text: string
  readonly reason: string
}

export type Verdict = {
  readonly outcome: Outcome
  readonly broken: ReadonlyArray<Broken>
  readonly deadBranches: ReadonlyArray<DeadBranch>
  readonly fieldUse?: FieldUse
}
