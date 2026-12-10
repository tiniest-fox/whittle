#!/usr/bin/env node
/**
 * whittle [--config <file>] [--base <ref> | [--files] <file>... | --all] [--json] [--no-cache]
 *
 * Narrows each type the change touched, one at a time, and reports who complains. It only
 * reports: it exits 0 whatever it finds, and 1 only when it cannot run.
 */
import { parseArgs } from "node:util"
import { formatReport, loadConfig, run, type Scope } from "../src/index.ts"

const usage = `whittle [--config <file>] [--base <ref> | [--files] <file>... | --all] [--json] [--no-cache]

  --config    the config module, default whittle.config.ts
  --base      measure the change from the merge-base with this ref, default the config's or main
  <file>...   mutate every declaration in these files, not only what changed
  --files     optional before the files; say it to make the choice explicit
  --all       mutate every declaration in the program; slow
  --json      print one JSON object instead of the report
  --no-cache  judge every mutation again and keep no verdict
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
    help: { type: "boolean", default: false },
  },
})

if (values.help) {
  process.stdout.write(usage)
  process.exit(0)
}

const scope: Scope = values.all
  ? { type: "all" }
  : values.files || positionals.length > 0
    ? { type: "files", files: positionals }
    : values.base === undefined
      ? { type: "change" }
      : { type: "change", base: values.base }

try {
  const config = await loadConfig(values.config)
  const started = Date.now()
  const { base, results } = run(config, {
    scope,
    cache: !values["no-cache"],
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
