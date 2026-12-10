/**
 * The report a person reads: what each narrowing broke, by file and declaration, with survivors
 * and dead branches first since they are the findings.
 */
import type { Result } from "../model/result.ts"

const outcomeText = {
  "breaks-in-src": "breaks in src",
  "breaks-only-in-tests": "breaks only in tests",
  survives: "survives",
} as const

const order = { survives: 0, "breaks-only-in-tests": 1, "breaks-in-src": 2 } as const

const describe = ({ mutation, verdict }: Result): Array<string> => {
  const field = verdict.fieldUse === undefined ? "" : `, field ${verdict.fieldUse}`
  const head = `  ${mutation.kind.padEnd(2)} ${mutation.target}: ${mutation.label} — ${outcomeText[verdict.outcome]}${field}`
  const first = verdict.broken[0]
  const where =
    first === undefined
      ? []
      : [
          `       e.g. ${first.file}:${first.line} TS${first.code}${verdict.broken.length > 1 ? ` (+${verdict.broken.length - 1} more)` : ""}`,
        ]
  const dead = verdict.deadBranches.map(
    (branch) =>
      `       dead: ${branch.file}:${branch.line} ${branch.text.split("\n")[0]} — ${branch.reason}`,
  )
  return [head, ...where, ...dead]
}

export const formatReport = (results: ReadonlyArray<Result>, base: string | undefined): string => {
  if (results.length === 0) {
    return `whittle: nothing to mutate${base === undefined ? "" : ` since ${base.slice(0, 10)}`}\n`
  }
  const byFile = Map.groupBy(results, (result) => result.mutation.file)
  const lines: Array<string> = []
  for (const [file, inFile] of [...byFile].toSorted(([a], [b]) => a.localeCompare(b))) {
    lines.push(file)
    const sorted = inFile.toSorted((a, b) => order[a.verdict.outcome] - order[b.verdict.outcome])
    lines.push(...sorted.flatMap(describe))
  }
  const count = (outcome: keyof typeof order): number =>
    results.filter((result) => result.verdict.outcome === outcome).length
  const dead = results.filter((result) => result.verdict.deadBranches.length > 0).length
  const cached = results.filter((result) => result.cached).length
  lines.push(
    "",
    `${results.length} mutations${base === undefined ? "" : ` since ${base.slice(0, 10)}`}, ${cached} from the cache: ` +
      `${count("survives")} survive (${dead} with a dead branch), ${count("breaks-only-in-tests")} break only in tests, ` +
      `${count("breaks-in-src")} break in src. Report only: nothing here fails a build.`,
  )
  return `${lines.join("\n")}\n`
}
