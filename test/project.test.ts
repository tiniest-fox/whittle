import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { createProject, resolveSubpathImport } from "../src/program/project.ts"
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

describe("createProject", () => {
  it("reads each package.json again, so a change between runs is seen", () => {
    const config = fixture({
      "src/a.ts": "export const a = 1\n",
      "lib/a.ts": "export const a = 2\n",
      "src/c.ts": 'import { a } from "#/a.ts"\nexport const c = a\n',
    })
    const target = (): string | undefined =>
      createProject(config)
        .getSourceFileOrThrow(join(config.root, "src/c.ts"))
        .getImportDeclarations()[0]
        ?.getModuleSpecifierSourceFile()
        ?.getFilePath()
    expect(target()).toBe(join(config.root, "src/a.ts"))
    writeFileSync(
      join(config.root, "package.json"),
      JSON.stringify({ name: "fixture", type: "module", imports: { "#/*": "./lib/*" } }),
    )
    expect(target()).toBe(join(config.root, "lib/a.ts"))
  })
})
