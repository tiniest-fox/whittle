/**
 * The key a verdict is cached under: a hash of the mutation's edit and the text of every file it
 * can affect, so a verdict is reused only while none of them has changed.
 */
import { createHash } from "node:crypto"
import type { Mutation } from "../model/mutation.ts"
import { verdictFormat } from "../model/verdict.ts"

/**
 * The key of a mutation's verdict. The mutation's paths are relative to the root, so a second
 * checkout shares it; `texts` holds the text of each file in `mutation.affects`, in order.
 */
export const keyOf = (mutation: Mutation, texts: ReadonlyArray<string>): string => {
  const hash = createHash("sha256")
  const { kind, label, file, edit, own } = mutation
  hash.update(JSON.stringify([verdictFormat, kind, label, file, edit, own]))
  for (const [index, affected] of mutation.affects.entries()) {
    hash.update(`\0${affected}\0`)
    hash.update(texts[index] ?? "")
  }
  return hash.digest("hex")
}
