# CLAUDE.md

whittle finds TypeScript types wider than anything uses. `README.md` says what it does and how
a verdict is reached; read it before changing a transformation.

## Before you finish

**`pnpm verify` must pass with zero warnings.** It runs fmt:check, tsc, oxlint, knip, the
tests and the build. Under Orkestra, the `verify` check (`.orkestra/checks/verify.sh`) runs
it after every step that changes files.

## How it is laid out

- `bin/whittle.ts` is the command line, and imports only `src/index.ts`, the public API a host's
  config and plugins import. `src/index.ts` only re-exports, grouped by surface (config, plugin,
  engine); an export added or removed there changes its group in `README.md`'s "What it
  exports" too. Everything else in `src/` is internal, in layers by responsibility:

  | where                 | owns                                                                                                 | may import                                                              |
  | --------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
  | `src/model/`          | plain data: `Mutation`, `Verdict`, `Scope`, `Result`; the one place paths become root-relative       | nothing else in `src/`                                                  |
  | `src/judge/`          | pure: errors and dead branches before and after an edit → `Verdict`; the cache key from file texts   | `model`                                                                 |
  | `src/program/`        | ts-morph: build the project, apply an edit, diagnostics, references, the import graph, dead branches | `model`, ts-morph, `node:fs`                                            |
  | `src/mutations/`      | generators: target finding, P1, P2, P4, B, E, type text; the plugin contract and dispatch            | `model`, ts-morph                                                       |
  | `src/io/`             | git, the cache on disk, config loading, the report                                                   | `model`, the plugin types, `node:fs`, `node:child_process`              |
  | `src/run.ts`          | the orchestrator: generation, the cache, reach, and handing checks out                               | every layer, but not ts-morph, `node:fs` or `node:child_process` itself |
  | `src/check-worker.ts` | checking a mutation with lazy baselines, in this thread or a worker thread; the worker entry         | the same as `src/run.ts`                                                |

  `.oxlintrc.json`'s `no-restricted-imports` overrides enforce the last column. A layer that
  needs another's work is handed it by `src/run.ts`, as `judge` is handed a `Probe` and
  `mutations`' `withReach` is handed a `reach`. `src/run.ts` and `src/check-worker.ts` are the
  only modules that wire layers together. `Mutation` and `Verdict` stay plain, serializable
  data: a worker is handed `ProgramOptions` and `Mutation`s, and hands back `Verdict`s.

- Node runs the `.ts` files directly in this checkout. A relative import names the `.ts` file
  it loads; the build (`tsconfig.build.json`) rewrites each one to `.js` in `dist/`, which is
  what npm publishes, because Node does not strip types under `node_modules`.
- `ts-morph` is re-exported from `src/index.ts`, so a plugin reads the same nodes as the core.
  Keep it a dependency, never a peer, so host and core always share one copy.
- `corpus/` is a synthetic workspace whittle runs against, with a plugin of its own.
  `test/corpus.test.ts` compares every verdict over it with `test/corpus.golden.json`, and
  every verdict over a scripted change to a git copy of it (`corpus/change.ts`) with
  `test/corpus-change.golden.json`. A change meant to keep verdicts leaves both files alone;
  one meant to change them re-records them with `pnpm vitest run test/corpus.test.ts -u`, so
  the difference is reviewed. Its `feature-NN` packages are written by `corpus/generate.ts`.
  `pnpm bench` times a fixed matrix of scenarios against the agreed targets, each in a fresh
  process, on generated copies of 439 and 1,639 files with and without the feature-to-feature
  chain; `pnpm bench <words>` runs only the scenarios named by every word (`--list` names them).
- whittle knows nothing of any host repository. A project's own transformations belong in a
  plugin in that project, never here.

## Releasing

Bump `version` in `package.json`, merge, then push the tag `v<version>`. A change that breaks
a host's config, a plugin or `--json` raises the major version, the minor while it is below 1.0.
The release workflow stages the package on npm, and a maintainer approves it with
`npm stage approve <id>`.
