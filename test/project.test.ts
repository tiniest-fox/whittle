import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { resolveSubpathImport } from "../src/program/project.ts"
import { fixture } from "./fixture.ts"

describe("resolveSubpathImport", () => {
  it("resolves `#/x` through the nearest package.json's imports", () => {
    const { root } = fixture({ "src/a/b.ts": "export const b = 1\n", "src/c.ts": "" })
    expect(resolveSubpathImport("#/a/b.ts", join(root, "src/c.ts"))).toBe(join(root, "src/a/b.ts"))
  })

  it("leaves a bare or relative specifier, and a missing file, to TypeScript", () => {
    const { root } = fixture({ "src/c.ts": "" })
    const from = join(root, "src/c.ts")
    expect([
      resolveSubpathImport("effect", from),
      resolveSubpathImport("./c.ts", from),
      resolveSubpathImport("#/missing.ts", from),
    ]).toEqual([undefined, undefined, undefined])
  })
})
