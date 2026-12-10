# whittle

Finds TypeScript types wider than anything uses. It narrows one type at a time, type-checks
the files that narrowing can affect, and reports who complains:

- **A source file breaks**: something really sends the case the type allows.
- **Only tests break**: nothing but a test sends it.
- **Nothing breaks**: the type is wider than anything uses. Where the narrowing makes a check
  on `null` or `undefined` impossible, or breaks the narrowed function's own body, that check
  is a **dead branch**, and the report names it.

It only reports. It exits 0 whatever it finds, and 1 only when it cannot run.

```bash
pnpm add -D @tiniestfox/whittle # Node 24 or later
```

## Running it

```bash
whittle --config whittle.config.ts    # what the change since the base touched
whittle --base origin/release         # measured from another branch
whittle src/a.ts src/b.ts             # every declaration in these files
whittle --files src/a.ts src/b.ts     # the same; --files is optional
whittle --all                         # every declaration; slow
whittle --jobs 2                      # at most two workers check at once
whittle --json                        # one JSON object, not the report
whittle --no-cache                    # judge everything again
```

`--base`, file arguments and `--all` each choose what to mutate. Given together, or `--files` with
no file after it, whittle names the conflict and exits 1 rather than letting one win. Without any
of them, the change is measured from the config's `base`, else `origin/main`, else `main`.

A run with many mutations to check spreads them over worker threads, each with a program of its
own: one per core by default, fewer when free memory cannot hold a program for each. `--jobs 1`
checks everything in one thread. A run with fewer than 32 mutations to check starts no worker,
since a worker first parses the whole program.

A change is every line added or edited since the merge-base with the base branch, committed or
not, and every line of a file git does not track yet. A declaration is mutated when any of its
lines changed. Test files are checked, never mutated.

## Transformations

| Kind | Narrows                                                                                                              | Where                                                            |
| ---- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `P1` | drops `?` with `undefined`, or `null`, from a parameter or a field; a named type is wrapped in `Exclude`             | every top-level function; every interface and type-literal alias |
| `P2` | drops one member of a parameter's union, written or named, by its literal or its discriminant                        | exported functions only                                          |
| `E`  | removes a field; its errors are split into **read** (TS2339, TS2551), **written-only** (TS2353, TS2561) or **other** | interfaces and type-literal aliases                              |
| `B`  | drops one error from a return type's error channel, for the types `errorChannels` names; a guard                     | explicit return types                                            |
| `P4` | drops `undefined` or `null` from a return type; a named type is wrapped in `Exclude`; a guard                        | explicit return types                                            |
| `F`  | a plugin's own; nothing in the core                                                                                  |                                                                  |

A parameter with a default value is left alone, and a union of more than 12 members is not
split.

## Configuring a project

A config is a TypeScript module exporting a config as `config` or as its default:

```ts
import { defineConfig } from "@tiniestfox/whittle"

export default defineConfig({
  root: "..", // relative to this file; defaults to its folder
  tsconfig: "tsconfig.json", // whose compiler options the program takes
  compilerOptions: { jsx: "react-jsx" }, // laid over them
  include: ["packages/*/src/**/*.ts", "packages/*/test/**/*.ts"],
  tests: ["**/test/**"],
  errorChannels: [{ type: "Result", argument: 1 }],
  plugins: [],
  cache: ".whittle/cache.json",
  base: "main",
})
```

Every file is in one program, whatever package it belongs to. A package's `#/*` imports are
resolved from its own `package.json`. An error counts only when it is new: the unmutated
program's own errors in a file are its baseline, so a file the shared program reads with
slightly wrong options still works.

## Plugins

A plugin adds a project's own transformations. It is handed the `project`, each changed
`sourceFile` and a `touched(node)` test, and returns mutations: one text edit each, with the
nodes whose `references` decide which files it can affect. That is the only way a plugin says
what a mutation reaches; the core finds the references and checks the files they fall in.

```ts
import type { Plugin, PluginMutation } from "@tiniestfox/whittle"

export const mine: Plugin = {
  name: "mine",
  mutations: ({ sourceFile, touched }): Array<PluginMutation> => [],
}
```

`ts-morph`'s `Node`, `Project`, `SyntaxKind` and `ts` are exported, so a plugin uses the same
copy as the core.

## Running it from code

```ts
import { formatReport, loadConfig, run } from "@tiniestfox/whittle"

const config = await loadConfig("whittle.config.ts")
const { base, results } = await run(config, { scope: { type: "change" }, cache: true })
process.stdout.write(formatReport(results, base))
```

`run` returns a promise, and `jobs` in its options is `--jobs`. Its results come back in the
order the mutations were generated, whichever worker checked them. Each `Result` holds the
`mutation`, its `verdict` and whether the verdict came from the cache.
Its paths are relative to the config's root: `mutation.file` is the file edited, and
`mutation.affects` lists every file the mutation can affect, the edited one among them.
`--json` prints the same results.

## What it exports

One entry point, `@tiniestfox/whittle`, grouped by who uses it:

| Surface | Exports                                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------------------------ |
| config  | `defineConfig`, `UserConfig`, `Config`, `ErrorChannel`                                                                         |
| plugin  | `Plugin`, `PluginContext`, `PluginMutation`, `Mutation`, `MutationKind`, `Edit`, and ts-morph's `Node`, `Project`, …           |
| engine  | `run`, `RunOptions`, `loadConfig`, `Scope`, `Result`, `Verdict`, `Outcome`, `FieldUse`, `Broken`, `DeadBranch`, `formatReport` |

## How a mutation is judged

1. The files it can affect are those that reference the narrowed declaration, and, up to three
   declarations out, those that reference a top-level declaration built from it. An error in a
   file that reaches the type by none of these paths, such as a plain structural assignment, is
   missed, and the mutation reads as surviving.
2. The edit is applied, those files are type-checked with source files first, and the file is
   put back. A narrowing a source file breaks stops at the first one, except a removed field,
   which stops at the first source file that reads it and is otherwise checked everywhere, to tell a read from a write.
   A file's baseline, its own errors in the unmutated program, is worked out only when it has an
   error after the edit.
3. On a survivor, a small `no-unnecessary-condition` runs over the same files: optional chaining,
   `??`, comparisons with `null` or `undefined`, and `typeof x === "undefined"` on a value that
   can no longer be either. What is new against the unmutated program is a dead branch.

On a workspace of about 1,600 files, a change to a little-used type takes about two seconds,
and a change to a type used everywhere takes one to two seconds once its verdicts are cached.

## The cache

A verdict is keyed by a hash of the mutation's edit and the text of every file in its file's
reverse import closure: the edited file and every file that imports it, directly or through
others, paths relative to the root. Every file that can reference the narrowed declaration
imports its file, so the verdict is reused only while none of them has changed, and a file that
newly imports and uses the type makes it check again. The key needs no reference search, and the
entry carries the files the mutation affects, so a cached verdict is answered without one. A file
that is not a module, or that declares globals, is reached without an import: its closure is the
whole program.

It is kept in `cache`, at most the 20,000 most recently used, and never fewer than the run just
used.

## Site

`site/` is the one-page site at https://whittle.tiniestfox.com, modelled on skore's: a reference
to using whittle, organized by task, in plain HTML and CSS, with no build step. It serves the
same content as plain text at `/llms.txt`. `site/index.html` and `site/llms.txt` are both
written by hand and say the same things in the same order, so a change to one is made to the
other.

`site/Dockerfile` serves it with nginx. It builds from the repository root, so `.git` is in the
context, and writes the commit it was built from to `/health` as `{"commit":"<sha>"}`.

```bash
docker build -f site/Dockerfile -t whittle-site . && docker run --rm -p 8080:80 whittle-site
```
