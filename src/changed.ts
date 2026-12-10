/**
 * What a change touched: every line added or edited since the merge-base with the base branch,
 * committed or not, and every line of a file git does not track yet.
 */
import { spawnSync } from "node:child_process"
import { resolve } from "node:path"

/** Lines of one file a change touched, `start` to `end` inclusive, from 1. */
export type LineRange = { readonly start: number; readonly end: number }

/** Each touched file, an absolute path, with its touched lines; `"all"` for a new file. */
export type Changed = ReadonlyMap<string, ReadonlyArray<LineRange> | "all">

const git = (root: string, ...args: ReadonlyArray<string>): string | undefined => {
  const ran = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  return ran.status === 0 ? ran.stdout : undefined
}

/** The commit a change starts from: the merge-base of HEAD with each candidate, the first found. */
export const findBase = (root: string, candidates: ReadonlyArray<string>): string => {
  for (const candidate of candidates) {
    const base = git(root, "merge-base", "HEAD", candidate)?.trim()
    if (base !== undefined && base !== "") {
      return base
    }
  }
  throw new Error(`no base to diff against: HEAD has no merge-base with ${candidates.join(" or ")}`)
}

/** Parse a zero-context `git diff` into each file's added or edited lines on the new side. */
export const parseDiff = (root: string, diff: string): Map<string, Array<LineRange>> => {
  const changed = new Map<string, Array<LineRange>>()
  let file: string | undefined
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++ ")) {
      file = line === "+++ /dev/null" ? undefined : resolve(root, line.slice("+++ b/".length))
      continue
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line)
    if (hunk === null || file === undefined) {
      continue
    }
    const start = Number(hunk[1])
    const count = hunk[2] === undefined ? 1 : Number(hunk[2])
    if (count > 0) {
      changed.set(file, [...(changed.get(file) ?? []), { start, end: start + count - 1 }])
    }
  }
  return changed
}

export const changedSince = (root: string, base: string): Changed => {
  const diff = git(root, "diff", "--unified=0", "--no-color", "--no-ext-diff", base, "--")
  if (diff === undefined) {
    throw new Error(`git diff against ${base} failed`)
  }
  // `git diff` names files from the top of the repository, `ls-files` from where it runs.
  const top = git(root, "rev-parse", "--show-toplevel")?.trim() ?? root
  const changed: Map<string, ReadonlyArray<LineRange> | "all"> = parseDiff(top, diff)
  for (const name of (git(root, "ls-files", "--others", "--exclude-standard") ?? "").split("\n")) {
    if (name !== "") {
      changed.set(resolve(root, name), "all")
    }
  }
  return changed
}
