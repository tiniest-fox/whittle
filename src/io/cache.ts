/**
 * Verdicts kept between runs, on disk, by the key `keyOf` gives. A file written by a version
 * whose verdicts could differ is ignored.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { type Verdict, verdictFormat as format } from "../model/verdict.ts"

/** More entries than this and the oldest are dropped when the cache is written. */
const kept = 20_000

export type Cache = {
  readonly get: (key: string) => Verdict | undefined
  readonly set: (key: string, verdict: Verdict) => void
  readonly save: () => void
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
