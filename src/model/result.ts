/** One mutation's result, as a run hands it back: paths relative to the root. */
import type { Mutation } from "./mutation.ts"
import type { Verdict } from "./verdict.ts"

export type Result = {
  readonly mutation: Omit<Mutation, "affects" | "file"> & {
    readonly file: string
    readonly affects: number
  }
  readonly verdict: Verdict
  readonly cached: boolean
}
