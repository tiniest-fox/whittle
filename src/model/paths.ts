/**
 * The one place absolute paths become relative to the root: a mutation as it is keyed and
 * reported, and a verdict as it is cached and reported.
 */
import { relative } from "node:path"
import type { Mutation } from "./mutation.ts"
import type { Verdict } from "./verdict.ts"

/** A path relative to the root, as a key and a report name it. */
export const relativePath = (root: string, file: string): string => relative(root, file)

export const relativeMutation = (root: string, mutation: Mutation): Mutation => ({
  ...mutation,
  file: relative(root, mutation.file),
  affects: mutation.affects.map((file) => relative(root, file)),
})

export const relativeVerdict = (root: string, verdict: Verdict): Verdict => ({
  ...verdict,
  broken: verdict.broken.map((error) => ({ ...error, file: relative(root, error.file) })),
  deadBranches: verdict.deadBranches.map((dead) => ({ ...dead, file: relative(root, dead.file) })),
})
