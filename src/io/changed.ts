/**
 * What a change touched: every line added or edited since the merge-base with the base branch,
 * committed or not, and every line of a file git does not track yet.
 */
import { spawnSync } from "node:child_process"
import { realpathSync } from "node:fs"
import { relative, resolve } from "node:path"
import type { Changed, LineRange } from "../model/change.ts"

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

/**
 * Options that pin every part of `git diff`'s output `parseDiff` reads, so the user's config
 * cannot change it: `diff.noprefix` and `diff.mnemonicPrefix` the `b/` it strips,
 * `diff.relative` which files are named and from where, `diff.interHunkContext` whether
 * unchanged lines between hunks are reported, `diff.algorithm` and `diff.indentHeuristic` which
 * lines a hunk claims, and a textconv driver what the lines are. `core.quotePath` is set apart,
 * on the command, so a non-ASCII name is printed as it is.
 */
const diffOptions = [
  "--unified=0",
  "--inter-hunk-context=0",
  "--src-prefix=a/",
  "--dst-prefix=b/",
  "--no-relative",
  "--diff-algorithm=myers",
  "--indent-heuristic",
  "--no-color",
  "--no-ext-diff",
  "--no-textconv",
] as const

export const changedSince = (root: string, base: string): Changed => {
  const diff = git(root, "-c", "core.quotePath=false", "diff", ...diffOptions, base, "--")
  if (diff === undefined) {
    throw new Error(`git diff against ${base} failed`)
  }
  // `git diff` names files from the top of the repository, which git reports with every symlink
  // resolved; `root` may be reached through one, and the program names files as `root` does.
  const top = realpathSync(git(root, "rev-parse", "--show-toplevel")?.trim() ?? root)
  const realRoot = realpathSync(root)
  const changed = new Map<string, ReadonlyArray<LineRange> | "all">(
    [...parseDiff(top, diff)].map(([file, lines]) => [
      resolve(root, relative(realRoot, file)),
      lines,
    ]),
  )
  // `ls-files` names files from where it runs, `root`; `-z` leaves them unquoted.
  for (const name of (git(root, "ls-files", "-z", "--others", "--exclude-standard") ?? "").split(
    "\0",
  )) {
    if (name !== "") {
      changed.set(resolve(root, name), "all")
    }
  }
  return changed
}
