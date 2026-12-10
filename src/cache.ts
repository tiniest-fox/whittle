/**
 * Verdicts kept between runs. A verdict is keyed by a hash of the mutation's edit and the text of
 * every file it can affect, so it is reused only while none of them has changed.
 */
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, relative } from "node:path"
import type { Project } from "ts-morph"
import type { Verdict } from "./check.ts"
import type { Mutation } from "./types.ts"

/** Bumped whenever a verdict this version gives could differ from one the last gave. */
const format = 1

/** More entries than this and the oldest are dropped when the cache is written. */
const kept = 20_000

export type Cache = {
  readonly get: (key: string) => Verdict | undefined
  readonly set: (key: string, verdict: Verdict) => void
  readonly save: () => void
}

/** The key of a mutation's verdict, with paths relative to `root` so a second checkout shares it. */
export const keyOf = (project: Project, root: string, mutation: Mutation): string => {
  const hash = createHash("sha256")
  const { kind, label, file, edit, own } = mutation
  hash.update(JSON.stringify([format, kind, label, relative(root, file), edit, own]))
  for (const affected of mutation.affects) {
    hash.update(`\0${relative(root, affected)}\0`)
    hash.update(project.getSourceFile(affected)?.getFullText() ?? "")
  }
  return hash.digest("hex")
}

/** The cache at `path`, or one kept only in memory when `path` is undefined. */
export const openCache = (path: string | undefined): Cache => {
  const entries = new Map<string, Verdict>()
  if (path !== undefined && existsSync(path)) {
    const stored: { readonly format?: number; readonly entries?: Record<string, Verdict> } =
      JSON.parse(readFileSync(path, "utf8"))
    if (stored.format === format) {
      for (const [key, verdict] of Object.entries(stored.entries ?? {})) {
        entries.set(key, verdict)
      }
    }
  }
  return {
    get: (key) => {
      const verdict = entries.get(key)
      if (verdict !== undefined) {
        // Move it to the end, so the entries dropped first are the longest unused.
        entries.delete(key)
        entries.set(key, verdict)
      }
      return verdict
    },
    set: (key, verdict) => {
      entries.set(key, verdict)
    },
    save: () => {
      if (path === undefined) {
        return
      }
      mkdirSync(dirname(path), { recursive: true })
      const all = [...entries]
      writeFileSync(path, JSON.stringify({ format, entries: Object.fromEntries(all.slice(-kept)) }))
    },
  }
}
