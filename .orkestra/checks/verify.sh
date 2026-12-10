#!/bin/bash
# ---
# description: >
#   Runs `pnpm verify`: formatting, types, lint, dead code, tests and the build, stopping at
#   the first failing stage. Every stage runs on every change.
# timeout_seconds: 300
# ---

# The whole chain takes a few seconds, so it runs as plain `pnpm verify`, with no skore in
# between to skip what already passed. If the suite grows slow, run it through
# `@tiniestfox/skore` as clinicail does, with `--seal git`: `src/io/changed.ts` starts `git`.
set -euo pipefail

exec pnpm verify
