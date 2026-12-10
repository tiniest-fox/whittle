import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, expectTypeOf, it } from "vitest"
import { type PluginContext, run } from "../src/index.ts"
import { fixture } from "./fixture.ts"

const judge = async (config: ReturnType<typeof fixture>, file = "src/lib.ts", cache = false) =>
  (await run(config, { scope: { type: "files", files: [join(config.root, file)] }, cache })).results

const find = (results: Awaited<ReturnType<typeof judge>>, label: string) => {
  const found = results.find((result) => result.mutation.label === label)
  if (found === undefined) {
    throw new Error(
      `no mutation "${label}" among: ${results.map((result) => result.mutation.label).join(", ")}`,
    )
  }
  return found
}

describe("P1 on a parameter", () => {
  it("survives with a dead branch when no caller leaves it out", async () => {
    const config = fixture({
      "src/lib.ts":
        "export const greet = (name?: string): string => (name === undefined ? 'hi' : `hi ${name}`)\n",
      "src/use.ts": "import { greet } from '#/lib.ts'\nexport const said = greet('Ada')\n",
    })
    const { verdict, mutation } = find(await judge(config), "make name required")
    expect(mutation.kind).toBe("P1")
    expect(verdict.outcome).toBe("survives")
    expect(verdict.deadBranches.map((branch) => branch.text)).toEqual(["name === undefined"])
  })

  it("breaks in src when a source file leaves it out", async () => {
    const config = fixture({
      "src/lib.ts": "export const greet = (name?: string): string => name ?? 'hi'\n",
      "src/use.ts": "import { greet } from '#/lib.ts'\nexport const said = greet()\n",
    })
    const { verdict } = find(await judge(config), "make name required")
    expect(verdict.outcome).toBe("breaks-in-src")
    expect(verdict.broken[0]).toMatchObject({ file: "src/use.ts", line: 2 })
  })

  it("breaks only in tests when only a test leaves it out", async () => {
    const config = fixture({
      "src/lib.ts": "export const greet = (name?: string): string => name ?? 'hi'\n",
      "src/use.ts": "import { greet } from '#/lib.ts'\nexport const said = greet('Ada')\n",
      "test/lib.test.ts": "import { greet } from '#/lib.ts'\nexport const tried = greet()\n",
    })
    expect(find(await judge(config), "make name required").verdict.outcome).toBe(
      "breaks-only-in-tests",
    )
  })

  it("narrows a named type that allows null", async () => {
    const config = fixture({
      "src/lib.ts":
        "type Value = string | null\nexport const size = (value: Value): number => value?.length ?? 0\n",
      "src/use.ts": "import { size } from '#/lib.ts'\nexport const n = size('x')\n",
    })
    const { verdict } = find(await judge(config), "drop null from value")
    expect(verdict.outcome).toBe("survives")
    expect(verdict.deadBranches.map((branch) => branch.text)).toContain("value?.length")
  })
})

describe("P2 on an exported function's union", () => {
  const files = {
    "src/lib.ts": [
      "export type Actor = { readonly type: 'Staff'; readonly id: string } | { readonly type: 'Participant'; readonly code: string }",
      "export const check = (actor: Actor): string => (actor.type === 'Staff' ? actor.id : actor.code)",
      "const hidden = (actor: Actor): string => actor.type",
      "export const used = hidden",
      "",
    ].join("\n"),
    "src/use.ts":
      "import { check } from '#/lib.ts'\nexport const r = check({ type: 'Staff', id: 's' })\n",
  }

  it("drops a member of a named union by its discriminant", async () => {
    const results = await judge(fixture(files))
    expect(find(results, `drop { readonly type: "Participant" } from actor`).verdict.outcome).toBe(
      "survives",
    )
    expect(find(results, `drop { readonly type: "Staff" } from actor`).verdict.outcome).toBe(
      "breaks-in-src",
    )
  })

  it("leaves a function that is not exported alone", async () => {
    const results = await judge(fixture(files))
    expect(
      results.filter(
        (result) => result.mutation.target === "hidden" && result.mutation.kind === "P2",
      ),
    ).toEqual([])
  })

  it("leaves a defaulted parameter alone", async () => {
    const results = await judge(
      fixture({
        "src/lib.ts":
          "export const f = (kind: 'a' | 'b' = 'a', mode: 'x' | 'y'): string => kind + mode\n",
      }),
    )
    expect(
      results
        .filter((result) => result.mutation.kind === "P2")
        .map((result) => result.mutation.label),
    ).toEqual(["drop 'x' from mode", "drop 'y' from mode"])
  })
})

describe("E on a field", () => {
  it("tells a field read from one only written", async () => {
    const config = fixture({
      "src/lib.ts": "export type Visit = { readonly at: string; readonly note: string }\n",
      "src/use.ts": [
        "import type { Visit } from '#/lib.ts'",
        "export const make = (): Visit => ({ at: 'now', note: 'n' })",
        "export const when = (visit: Visit): string => visit.at",
        "",
      ].join("\n"),
    })
    const results = await judge(config)
    expect(find(results, "remove at").verdict).toMatchObject({
      outcome: "breaks-in-src",
      fieldUse: "read",
    })
    expect(find(results, "remove note").verdict).toMatchObject({
      outcome: "breaks-in-src",
      fieldUse: "written-only",
    })
  })
})

describe("the guards", () => {
  it("drops null from a return type, and an error from a configured error channel", async () => {
    const config = fixture(
      {
        "src/lib.ts": [
          "type Result<A, E> = { ok: true; value: A } | { ok: false; error: E }",
          "export const find = (id: string): string | null => (id === '' ? null : id)",
          "export const parse = (text: string): Result<number, 'Empty' | 'NaN'> =>",
          "  text === '' ? { ok: false, error: 'Empty' } : { ok: true, value: Number(text) }",
          "",
        ].join("\n"),
      },
      { errorChannels: [{ type: "Result", argument: 1 }] },
    )
    const results = await judge(config)
    expect(find(results, "drop null from the return type").verdict.outcome).toBe("breaks-in-src")
    expect(find(results, `drop the error 'Empty'`).verdict.outcome).toBe("breaks-in-src")
    expect(find(results, `drop the error 'NaN'`).verdict.outcome).toBe("survives")
  })

  it("drops null from a named return type by wrapping it in Exclude", async () => {
    const config = fixture({
      "src/lib.ts": [
        "type Name = string | null",
        "export const name = (id: string): Name => (id === '' ? null : id)",
        "",
      ].join("\n"),
    })
    const { mutation, verdict } = find(await judge(config), "drop null from the return type")
    expect(mutation.kind).toBe("P4")
    expect(mutation.edit.text).toBe("Exclude<Name, null>")
    expect(verdict.outcome).toBe("breaks-in-src")
  })
})

describe("the cache", () => {
  it("reuses a verdict until a file the mutation can affect changes", async () => {
    const config = fixture({
      "src/lib.ts": "export const greet = (name?: string): string => name ?? 'hi'\n",
      "src/use.ts": "import { greet } from '#/lib.ts'\nexport const said = greet('Ada')\n",
    })
    const first = find(await judge(config, "src/lib.ts", true), "make name required")
    const second = find(await judge(config, "src/lib.ts", true), "make name required")
    expect([first.cached, second.cached]).toEqual([false, true])
    expect(second.verdict).toEqual(first.verdict)
    writeFileSync(
      join(config.root, "src/use.ts"),
      "import { greet } from '#/lib.ts'\nexport const said = greet()\n",
    )
    const third = find(await judge(config, "src/lib.ts", true), "make name required")
    expect(third).toMatchObject({ cached: false, verdict: { outcome: "breaks-in-src" } })
  })

  it("keeps a verdict, and the files it affects, while files outside its import closure change", async () => {
    const config = fixture({
      "src/lib.ts": "export const greet = (name?: string): string => name ?? 'hi'\n",
      "src/use.ts": "import { greet } from '#/lib.ts'\nexport const said = greet('Ada')\n",
      "src/apart.ts": "export const apart = 1\n",
    })
    const first = find(await judge(config, "src/lib.ts", true), "make name required")
    writeFileSync(join(config.root, "src/apart.ts"), "export const apart = 2\n")
    const second = find(await judge(config, "src/lib.ts", true), "make name required")
    expect(second).toEqual({ ...first, cached: true })
    expect(second.mutation.affects).toEqual(["src/lib.ts", "src/use.ts"])
  })

  it("checks again when a file newly imports and references the type", async () => {
    const config = fixture({
      "src/lib.ts": "export const greet = (name?: string): string => name ?? 'hi'\n",
      "src/use.ts": "import { greet } from '#/lib.ts'\nexport const said = greet('Ada')\n",
    })
    const first = find(await judge(config, "src/lib.ts", true), "make name required")
    expect(first.verdict.outcome).toBe("survives")
    writeFileSync(
      join(config.root, "src/late.ts"),
      "import { greet } from '#/lib.ts'\nexport const bare = greet()\n",
    )
    const second = find(await judge(config, "src/lib.ts", true), "make name required")
    expect(second).toMatchObject({ cached: false, verdict: { outcome: "breaks-in-src" } })
    expect(second.mutation.affects).toEqual(["src/late.ts", "src/lib.ts", "src/use.ts"])
  })
})

describe("checking in workers", () => {
  it("gives the verdicts one thread gives, in the order the mutations were generated", async () => {
    // Enough mutations that a run with more than one job starts workers.
    const functions = Array.from(
      { length: 20 },
      (_, index) =>
        `export const f${index} = (a?: string, b: 'x' | 'y' = 'x', c?: number | null): string => a ?? b + String(c)`,
    )
    const config = fixture({
      "src/lib.ts": `${functions.join("\n")}\n`,
      "src/use.ts": `import { f3, f7 } from '#/lib.ts'\nexport const u = f3() + f7('a', 'y', null)\n`,
    })
    const files = { type: "files", files: [join(config.root, "src/lib.ts")] } as const
    const one = await run(config, { scope: files, cache: false, jobs: 1 })
    const many = await run(config, { scope: files, cache: false, jobs: 3 })
    expect(one.results.length).toBeGreaterThanOrEqual(32)
    expect(many.results).toEqual(one.results)
    expect(many.results.some((result) => result.verdict.outcome === "breaks-in-src")).toBe(true)
  }, 60_000)
})

describe("a result", () => {
  it("lists the files its mutation affects, relative to the root, the edited one among them", async () => {
    const config = fixture({
      "src/lib.ts": "export const greet = (name?: string): string => name ?? 'hi'\n",
      "src/use.ts": "import { greet } from '#/lib.ts'\nexport const said = greet('Ada')\n",
      "src/apart.ts": "export const apart = 1\n",
    })
    const { mutation } = find(await judge(config), "make name required")
    expect(mutation.file).toBe("src/lib.ts")
    expect(mutation.affects).toEqual(["src/lib.ts", "src/use.ts"])
    expect(JSON.parse(JSON.stringify(mutation)).affects).toEqual(["src/lib.ts", "src/use.ts"])
  })
})

describe("the plugin contract", () => {
  it("hands a plugin no way to find references of its own", () => {
    expectTypeOf<keyof PluginContext>().toEqualTypeOf<"project" | "sourceFile" | "touched">()
  })
})
