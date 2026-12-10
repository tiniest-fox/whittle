/**
 * whittle's golden results over the corpus, `corpus/`:
 *
 * - `corpus.golden.json`: every verdict over the hand-written packages, mutated whole.
 * - `corpus-change.golden.json`: every verdict over a scripted change to a copy of the corpus,
 *   so what a change selects (the base, the changed lines, what they touch) is held too.
 *
 * A change that should not change a verdict leaves both files as they are; one that should
 * records them with `pnpm vitest run test/corpus.test.ts -u`, and the difference is read in
 * review.
 */
import { readdirSync, readFileSync, rmSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it, vi } from "vitest"
import { changedCopy, neutralGit } from "../corpus/change.ts"
import { corpusConfig, corpusScope, handWritten } from "../corpus/corpus.ts"
import { featureNames, generated } from "../corpus/generate.ts"
import { type Result, run } from "../src/index.ts"

/** Results as they are recorded: sorted, without `cached`, and with no absolute path. */
const recorded = (results: ReadonlyArray<Result>, root: string): string => {
  const sorted = results
    .map(({ cached: _cached, ...result }) => result)
    .toSorted(
      (a, b) =>
        a.mutation.file.localeCompare(b.mutation.file) ||
        a.mutation.edit.start - b.mutation.edit.start ||
        a.mutation.kind.localeCompare(b.mutation.kind) ||
        a.mutation.label.localeCompare(b.mutation.label),
    )
  // A message can name a file by its absolute path; the corpus sits elsewhere in each checkout.
  return `${JSON.stringify(sorted, undefined, 2).replaceAll(root, "<corpus>")}\n`
}

describe("the corpus", () => {
  it("holds exactly what corpus/generate.ts writes", async () => {
    const { root } = await corpusConfig()
    const packages = readdirSync(join(root, "packages")).toSorted()
    expect(packages).toEqual([...handWritten, ...featureNames()].toSorted())
    // Every file in a generated package, so a stray one fails as surely as a changed one.
    const onDisk = Object.fromEntries(
      featureNames().flatMap((feature) => {
        const folder = join(root, "packages", feature)
        return readdirSync(folder, { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isFile())
          .map((entry) => {
            const path = relative(root, join(entry.parentPath, entry.name))
            return [path, readFileSync(join(root, path), "utf8")]
          })
      }),
    )
    expect(onDisk).toEqual(Object.fromEntries(generated()))
  })

  it("gives the recorded verdicts", { timeout: 300_000 }, async () => {
    const config = await corpusConfig()
    const { results } = await run(config, { scope: corpusScope(config), cache: false })
    await expect(recorded(results, config.root)).toMatchFileSnapshot("./corpus.golden.json")
  })

  it("gives the recorded verdicts for a scripted change", { timeout: 120_000 }, async () => {
    const config = await corpusConfig()
    // whittle's own git calls during the run see the same neutral environment as the script's.
    for (const [name, value] of Object.entries(neutralGit(process.env))) {
      vi.stubEnv(name, value)
    }
    const { root, main } = changedCopy(config.root)
    try {
      // No base is named, so the run falls back from `origin/main`, which is missing, to `main`.
      const { base, results } = await run(
        { ...config, root },
        { scope: { type: "change" }, cache: false },
      )
      expect(base).toBe(main)
      await expect(recorded(results, root)).toMatchFileSnapshot("./corpus-change.golden.json")
    } finally {
      rmSync(root, { recursive: true, force: true })
      vi.unstubAllEnvs()
    }
  })
})
