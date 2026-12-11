/**
 * The key a verdict is cached under: a hash of the mutation's edit and of every file in its
 * file's reverse import closure, so a verdict is reused only while nothing that could reach the
 * narrowed declaration has changed. The closure is known before any reference search, so a hit
 * skips the search entirely.
 */
import { createHash } from "node:crypto"
import type { Mutation } from "../model/mutation.ts"
import { verdictFormat } from "../model/verdict.ts"

/** One file of a closure: its path relative to the root, and its text. */
export type ClosureFile = { readonly path: string; readonly text: string }

/** A hash of a closure's files, whatever order they come in. Worked out once per edited file. */
export const digestOf = (closure: ReadonlyArray<ClosureFile>): string => {
  const hash = createHash("sha256")
  for (const { path, text } of closure.toSorted((a, b) => (a.path < b.path ? -1 : 1))) {
    hash.update(`\0${path}\0`)
    hash.update(text)
  }
  return hash.digest("hex")
}

/**
 * The key of a mutation's verdict. The mutation's paths are relative to the root, so a second
 * checkout shares it; `closure` is the `digestOf` its file's reverse import closure.
 */
export const keyOf = (mutation: Omit<Mutation, "affects">, closure: string): string => {
  const { kind, label, file, edit, own } = mutation
  return createHash("sha256")
    .update(JSON.stringify([verdictFormat, kind, label, file, edit, own, closure]))
    .digest("hex")
}
