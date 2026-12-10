import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { neutralGit } from "../corpus/change.ts"
import { changedSince, parseDiff } from "../src/io/changed.ts"

describe("parseDiff", () => {
  it("reads each file's added lines from a zero-context diff, and skips deletions", () => {
    const diff = [
      "diff --git a/src/a.ts b/src/a.ts",
      "--- a/src/a.ts",
      "+++ b/src/a.ts",
      "@@ -3,0 +4,2 @@",
      "+one",
      "+two",
      "@@ -10 +12 @@",
      "-old",
      "+new",
      "@@ -20,2 +23,0 @@",
      "diff --git a/src/gone.ts b/src/gone.ts",
      "--- a/src/gone.ts",
      "+++ /dev/null",
      "@@ -1 +0,0 @@",
    ].join("\n")
    expect([...parseDiff("/repo", diff)]).toEqual([
      [
        "/repo/src/a.ts",
        [
          { start: 4, end: 5 },
          { start: 12, end: 12 },
        ],
      ],
    ])
  })
})

/** `count` numbered lines, those in `edited` reworded. */
const lines = (count: number, edited: ReadonlyArray<number> = []): string =>
  Array.from({ length: count }, (_, i) =>
    edited.includes(i + 1) ? `edited ${i + 1}\n` : `line ${i + 1}\n`,
  ).join("")

describe("changedSince", () => {
  const made: Array<string> = []
  afterEach(() => {
    for (const dir of made.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
    vi.unstubAllEnvs()
  })

  it("selects the same lines under any diff config, with the root reached through a symlink", () => {
    for (const [name, value] of Object.entries(neutralGit(process.env))) {
      vi.stubEnv(name, value)
    }
    const dir = realpathSync(mkdtempSync(join(tmpdir(), "whittle-changed-")))
    made.push(dir)
    const repo = join(dir, "repo")
    const git = (...args: ReadonlyArray<string>): string => {
      const ran = spawnSync("git", args, { cwd: repo, encoding: "utf8" })
      expect({ status: ran.status, stderr: ran.stderr }).toMatchObject({ status: 0 })
      return ran.stdout.trim()
    }
    mkdirSync(join(repo, "pkg", "src"), { recursive: true })
    writeFileSync(join(repo, "pkg", "src", "a.ts"), lines(20))
    writeFileSync(join(repo, "pkg", "src", "café.ts"), lines(3))
    writeFileSync(join(repo, "other.ts"), lines(3))
    git("init", "--quiet", "--initial-branch=main")
    git("add", ".")
    git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "--quiet", "-m", "base")
    const base = git("rev-parse", "HEAD")
    // Each setting changes what a plain `git diff` prints or which lines it claims.
    for (const [key, value] of Object.entries({
      "diff.noprefix": "true",
      "diff.mnemonicPrefix": "true",
      "diff.relative": "true",
      "diff.interHunkContext": "10",
      "core.quotePath": "true",
    })) {
      git("config", key, value)
    }
    writeFileSync(join(repo, "pkg", "src", "a.ts"), lines(20, [3, 9]))
    writeFileSync(join(repo, "pkg", "src", "café.ts"), lines(3, [2]))
    writeFileSync(join(repo, "other.ts"), lines(3, [1]))
    writeFileSync(join(repo, "pkg", "src", "new.ts"), lines(1))
    symlinkSync(repo, join(dir, "link"))
    const root = join(dir, "link", "pkg")

    expect(Object.fromEntries(changedSince(root, base))).toEqual({
      [join(root, "src", "a.ts")]: [
        { start: 3, end: 3 },
        { start: 9, end: 9 },
      ],
      [join(root, "src", "café.ts")]: [{ start: 2, end: 2 }],
      [join(dir, "link", "other.ts")]: [{ start: 1, end: 1 }],
      [join(root, "src", "new.ts")]: "all",
    })
  })
})
