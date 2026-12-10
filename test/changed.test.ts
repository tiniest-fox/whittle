import { describe, expect, it } from "vitest"
import { parseDiff } from "../src/io/changed.ts"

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
