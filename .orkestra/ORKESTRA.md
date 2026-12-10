# Working in whittle

`CLAUDE.md` is the entry point and is kept true. Read it, then `README.md`, before anything
else.

- **The `verify` check runs after your turn.** It runs `pnpm verify`, which ends with the
  build. While you work, run only what your change touches — `pnpm check`, `pnpm lint`, and
  the test files you changed — and do not report a check as passing without running it.
- **whittle knows nothing of any host repository.** A transformation one project needs is a
  plugin in that project, never a change here.
- **Never change `../orkestra`.** A change Orkestra needs is a trak in that repository.
- **Never publish to npm.** A release is a version raised in `package.json` and a tag pushed
  by a person; the `release` workflow stages it, and a person approves it.
