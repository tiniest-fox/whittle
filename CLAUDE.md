# CLAUDE.md

whittle finds TypeScript types wider than anything uses. `README.md` says what it does and how
a verdict is reached; read it before changing a transformation.

## Before you finish

**`pnpm verify` must pass with zero warnings.** It runs fmt:check, tsc, oxlint, knip, the
tests and the build. Under Orkestra, the `verify` check (`.orkestra/checks/verify.sh`) runs
it after every step that changes files.

## How it is laid out

- `bin/whittle.ts` is the command line; `src/index.ts` is the public API a host's config and
  plugins import. Everything else in `src/` is internal.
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
  the difference is reviewed. Its `feature-NN` packages are written by `corpus/generate.ts`;
  `pnpm bench` times a run.
- whittle knows nothing of any host repository. A project's own transformations belong in a
  plugin in that project, never here.

## Releasing

Bump `version` in `package.json`, merge, then push the tag `v<version>`. The release workflow
stages the package on npm, and a maintainer approves it with `npm stage approve <id>`.
