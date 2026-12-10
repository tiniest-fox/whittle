/** A computation that either succeeds with a value or fails with a tagged error. */
export type Result<A, E> =
  | { readonly ok: true; readonly value: A }
  | { readonly ok: false; readonly error: E }

export const ok = <A>(value: A): Result<A, never> => ({ ok: true, value })

export const err = <E>(error: E): Result<never, E> => ({ ok: false, error })

export const map = <A, B, E>(result: Result<A, E>, f: (value: A) => B): Result<B, E> =>
  result.ok ? ok(f(result.value)) : result

export const flatMap = <A, B, E, F>(
  result: Result<A, E>,
  f: (value: A) => Result<B, F>,
): Result<B, E | F> => (result.ok ? f(result.value) : result)

export const getOrElse = <A, E>(result: Result<A, E>, fallback: (error: E) => A): A =>
  result.ok ? result.value : fallback(result.error)
