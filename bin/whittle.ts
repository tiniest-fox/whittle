#!/usr/bin/env node
/**
 * whittle [--config <file>] [--base <ref> | [--files] <file>... | --all] [--jobs <n>] [--json]
 *         [--no-cache]
 *
 * Narrows each type the change touched, one at a time, and reports who complains. It only
 * reports: it exits 0 whatever it finds, and 1 only when it cannot run, or when the flags
 * that choose what to mutate contradict each other.
 */
import { parseArgs } from "node:util"
import { formatReport, loadConfig, run, type Scope } from "../src/index.ts"

const usage = `whittle [--config <file>] [--base <ref> | [--files] <file>... | --all] [--jobs <n>] [--json] [--no-cache]

  --config    the config module, default whittle.config.ts
  --base      measure the change from the merge-base with this ref; default the config's base,
              else origin/main, else main
  <file>...   mutate every declaration in these files, not only what changed
  --files     optional before the files; say it to make the choice explicit
  --all       mutate every declaration in the program; slow
  --jobs      how many workers may check at once; 1 checks in one thread. Default: one per
              core, fewer when free memory is short. A run with few mutations uses none
  --json      print one JSON object instead of the report
  --no-cache  judge every mutation again and keep no verdict

--base, <file>... and --all each choose what to mutate; give at most one.
`

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: "string", default: "whittle.config.ts" },
    base: { type: "string" },
    files: { type: "boolean", default: false },
    all: { type: "boolean", default: false },
    json: { type: "boolean", default: false },
    "no-cache": { type: "boolean", default: false },
    jobs: { type: "string" },
    help: { type: "boolean", default: false },
  },
})

if (values.help) {
  process.stdout.write(usage)
  process.exit(0)
}

/** The scope the flags and arguments ask for, or why they contradict each other. */
const choose = (): Scope | string => {
  const files = values.files || positionals.length > 0
  const chosen = [
    values.all && "--all",
    values.base !== undefined && "--base",
    files && (positionals.length > 0 ? "file arguments" : "--files"),
  ].filter((choice) => choice !== false)
  if (chosen.length > 1) return `${chosen.join(" and ")} each choose what to mutate; give one`
  if (values.files && positionals.length === 0) return "--files needs at least one file"
  if (values.all) return { type: "all" }
  if (files) return { type: "files", files: positionals }
  return values.base === undefined ? { type: "change" } : { type: "change", base: values.base }
}

const scope = choose()
if (typeof scope === "string") {
  process.stderr.write(`whittle: ${scope}\n`)
  process.exit(1)
}

const jobs = values.jobs === undefined ? undefined : Number(values.jobs)
if (jobs !== undefined && !(Number.isInteger(jobs) && jobs >= 1)) {
  process.stderr.write(`whittle: --jobs needs a whole number of 1 or more\n`)
  process.exit(1)
}

try {
  const config = await loadConfig(values.config)
  const started = Date.now()
  const { base, results } = await run(config, {
    scope,
    cache: !values["no-cache"],
    ...(jobs === undefined ? {} : { jobs }),
    onResult: (result, done, total) => {
      process.stderr.write(
        `\r${done}/${total} ${result.cached ? "cached" : "checked"} ${result.mutation.target}`
          .padEnd(80)
          .slice(0, 80),
      )
    },
  })
  process.stderr.write(`\r${" ".repeat(80)}\r`)
  process.stdout.write(
    values.json
      ? `${JSON.stringify({ base, seconds: (Date.now() - started) / 1000, results }, undefined, 2)}\n`
      : formatReport(results, base),
  )
} catch (error) {
  process.stderr.write(`whittle: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exit(1)
}
