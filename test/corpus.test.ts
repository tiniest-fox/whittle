/**
 * whittle's golden result: every verdict it gives over the corpus, `corpus/`, compared with
 * `corpus.golden.json`. A change that should not change a verdict leaves the file as it is; one
 * that should is recorded with `pnpm vitest run test/corpus.test.ts -u`, and the difference is
 * read in review.
 */
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { corpusConfig, corpusScope, handWritten } from "../corpus/corpus.ts"
import { featureNames, generated } from "../corpus/generate.ts"
import { run } from "../src/run.ts"

describe("the corpus", () => {
  it("holds exactly what corpus/generate.ts writes", async () => {
    const { root } = await corpusConfig()
    const packages = readdirSync(join(root, "packages")).toSorted()
    expect(packages).toEqual([...handWritten, ...featureNames()].toSorted())
    const expected = Object.fromEntries(generated())
    const onDisk = Object.fromEntries(
      Object.keys(expected).map((path) => [path, readFileSync(join(root, path), "utf8")]),
    )
    expect(onDisk).toEqual(expected)
  })

  it("gives the recorded verdicts", { timeout: 300_000 }, async () => {
    const config = await corpusConfig()
    const { results } = run(config, { scope: corpusScope(config), cache: false })
    const recorded = results
      .map(({ cached: _cached, ...result }) => result)
      .toSorted(
        (a, b) =>
          a.mutation.file.localeCompare(b.mutation.file) ||
          a.mutation.edit.start - b.mutation.edit.start ||
          a.mutation.kind.localeCompare(b.mutation.kind) ||
          a.mutation.label.localeCompare(b.mutation.label),
      )
    // A message can name a file by its absolute path; the corpus sits elsewhere in each checkout.
    const text = JSON.stringify(recorded, undefined, 2).replaceAll(config.root, "<corpus>")
    await expect(`${text}\n`).toMatchFileSnapshot("./corpus.golden.json")
  })
})
