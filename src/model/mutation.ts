/**
 * A mutation: one text edit that narrows one type. The core applies it, type-checks the files it
 * can affect and turns what fails into a verdict. Plain data, so it can cross a worker boundary.
 */

/**
 * Which transformation made a mutation.
 *
 * - `P1` drops `?`, `undefined` or `null` from a parameter or a property.
 * - `P2` drops one member of a parameter's union, on exported functions only.
 * - `E` removes a field from a type.
 * - `F` is a plugin's own narrowing, such as an Effect `Schema.optionalKey` made required.
 * - `B` drops one error from a return type's error channel; a guard.
 * - `P4` drops `undefined` or `null` from a return type; a guard.
 */
export type MutationKind = "P1" | "P2" | "E" | "F" | "B" | "P4"

/** One text edit to one file: the characters from `start` to `end` become `text`. */
export type Edit = {
  readonly start: number
  readonly end: number
  readonly text: string
}

/**
 * Its paths are absolute while a run works on it, and relative to the root once a run hands it
 * back in a `Result`.
 */
export type Mutation = {
  readonly kind: MutationKind
  /** The file edited. */
  readonly file: string
  /** The declaration narrowed: a function, a type or a schema, by name. */
  readonly target: string
  /** What the edit does, in a few words: `drop null from value`. */
  readonly label: string
  readonly edit: Edit
  /**
   * The function whose parameter is narrowed, from `start` to `end` before the edit. An error
   * inside it is the function's own body breaking, a dead branch, and never a caller. Undefined
   * where any error is a use, as for a field or a return type.
   */
  readonly own: { readonly start: number; readonly end: number } | undefined
  /** Whether it removes a field, so its errors are told apart as read or written-only. */
  readonly removesField: boolean
  /** Every file it can affect, the edited file among them, sorted. */
  readonly affects: ReadonlyArray<string>
}

/** The generic type named in a return type whose argument is an error channel, for `B`. */
export type ErrorChannel = {
  /** The type's name, the last part of a qualified one: `Result` for `Result.Result<A, E>`. */
  readonly type: string
  /** Which type argument holds the errors, from 0. */
  readonly argument: number
}
