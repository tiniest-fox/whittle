/** One mutation's result, as a run hands it back: every path relative to the root. */
import type { Mutation } from "./mutation.ts"
import type { Verdict } from "./verdict.ts"

export type Result = {
  /** The mutation as it was judged: `file` and each of `affects` relative to the root. */
  readonly mutation: Mutation
  readonly verdict: Verdict
  readonly cached: boolean
}
