import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { fixture } from "./fixture.ts"

const bin = resolve(import.meta.dirname, "../bin/whittle.ts")

/** Run the CLI in a fixture with a config of its own, and parse its `--json` output. */
const cli = (root: string, args: ReadonlyArray<string>) => {
  const output = execFileSync(process.execPath, [bin, "--json", "--no-cache", ...args], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  })
  const parsed: { results: ReadonlyArray<unknown> } = JSON.parse(output)
  return parsed.results
}

describe("the CLI's scope", () => {
  const { root } = fixture({
    "src/lib.ts": "export const greet = (name?: string): string => name ?? 'hi'\n",
    "src/use.ts": "import { greet } from '#/lib.ts'\nexport const said = greet('Ada')\n",
    "src/other.ts": "export const shout = (word?: string): string => word ?? 'HEY'\n",
  })
  writeFileSync(
    join(root, "whittle.config.ts"),
    `export default { tsconfig: "tsconfig.json", include: ["src/**/*.ts"], tests: [] }\n`,
  )

  it("selects the files named by arguments alone, as --files does", () => {
    const bare = cli(root, ["src/lib.ts"])
    expect(bare).not.toHaveLength(0)
    expect(bare).toEqual(cli(root, ["--files", "src/lib.ts"]))
    expect(JSON.stringify(bare)).not.toContain("shout")
  }, 60_000)
})
