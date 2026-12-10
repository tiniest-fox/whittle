/**
 * Verdicts kept between runs, on disk, by the key `keyOf` gives. Each entry carries the files
 * its mutation affects, so a hit needs no reference search. A file written by a version whose
 * entries could differ is ignored.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { type Verdict, verdictFormat as format } from "../model/verdict.ts"

/** More entries than this and the longest unused are dropped, but never one this run used. */
const kept = 20_000

/** A cached verdict, and every file its mutation affects, relative to the root. */
export type Entry = { readonly verdict: Verdict; readonly affects: ReadonlyArray<string> }

export type Cache = {
  readonly get: (key: string) => Entry | undefined
  readonly set: (key: string, entry: Entry) => void
  readonly save: () => void
}
/** The cache at `path`, or one kept only in memory when `path` is undefined. */
export const openCache = (path: string | undefined): Cache => {
  const entries = new Map<string, Entry>()
  /** Every key this run read or wrote: none of them is dropped when the cache is written. */
  const used = new Set<string>()
  if (path !== undefined && existsSync(path)) {
    const stored: { readonly format?: number; readonly entries?: Record<string, Entry> } =
      JSON.parse(readFileSync(path, "utf8"))
    if (stored.format === format) {
      for (const [key, entry] of Object.entries(stored.entries ?? {})) {
        entries.set(key, entry)
      }
    }
  }
  return {
    get: (key) => {
      const entry = entries.get(key)
      if (entry !== undefined) {
        used.add(key)
      }
      return entry
    },
    set: (key, entry) => {
      used.add(key)
      entries.set(key, entry)
    },
    save: () => {
      if (path === undefined) {
        return
      }
      mkdirSync(dirname(path), { recursive: true })
      // The entries this run did not use, oldest first, then those it did.
      const unused = [...entries].filter(([key]) => !used.has(key))
      const fresh = [...used].map((key) => [key, entries.get(key)] as const)
      const room = Math.max(0, kept - fresh.length)
      const all = [...(room === 0 ? [] : unused.slice(-room)), ...fresh]
      writeFileSync(path, JSON.stringify({ format, entries: Object.fromEntries(all) }))
    },
  }
}
