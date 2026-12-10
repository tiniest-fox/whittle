/**
 * whittle's benchmark: a fixed matrix of scenarios, each timed in a fresh process through the
 * public `run`, with its peak memory summed over that process and every process it starts.
 *
 * The matrix runs on copies of the corpus at two sizes, 100 features (439 files) and 400 (1,639
 * files), each in two shapes: `chain`, where every feature reads the one before it, as the
 * committed corpus does; and `no-chain`, where none does. On each copy:
 *
 * - `sweep bench`: every file of the hand-written packages, uncached.
 * - `sweep all`: every file, uncached, as `--all`.
 * - `change <edit> cold|warm`, at 1,639 files only: a one-line edit on a branch, run in change
 *   scope with the cache on, first with no cache file and then with the one that run wrote.
 *   `leaf` edits one feature's own type, `five` the same in five features, and `money` the
 *   `Money` interface every feature reads.
 *
 * A scenario with a target reports whether it met it; the run fails on none.
 *
 *     node corpus/bench.ts                    # the whole matrix
 *     node corpus/bench.ts 1639 money         # scenarios whose name has every word given
 *     node corpus/bench.ts --list             # the scenarios' names
 *
 * Profile a scenario with `node --cpu-prof corpus/bench.ts <words>`: each process it starts
 * inherits the flag and writes a profile of its own.
 */
import { fork } from "node:child_process"
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { run, type Scope } from "../src/index.ts"
import { git, gitEnv } from "./change.ts"
import { corpusConfig, corpusScope, handWritten } from "./corpus.ts"
import { type Shape, writeFeatures } from "./generate.ts"

type Edit = "leaf" | "five" | "money"
type Cache = "cold" | "warm"

type Target = { readonly seconds: number; readonly gigabytes?: number }

type Scenario = {
  readonly shape: Shape
  readonly run:
    | { readonly type: "sweep"; readonly scope: "bench" | "all" }
    | { readonly type: "change"; readonly edit: Edit; readonly cache: Cache }
  readonly target?: Target
}

/** What one scenario's process reports, and the peak memory measured around it. */
type Measured = {
  readonly mutations: number
  readonly cached: number
  readonly seconds: number
  readonly bytes: number
}

/** What a scenario's process sends back: `Measured`, with its own peak in place of the total. */
type Reported = Omit<Measured, "bytes"> & { readonly ownBytes: number }

const isReported = (value: unknown): value is Reported =>
  typeof value === "object" &&
  value !== null &&
  ["mutations", "cached", "seconds", "ownBytes"].every(
    (key) => key in value && typeof Reflect.get(value, key) === "number",
  )

/** One run, as the parent hands it to the process that times it. */
type Job = {
  readonly root: string
  readonly scope: "bench" | "all" | "change"
  readonly cache: boolean
}

const small: Shape = { features: 100, chain: true }
const large: Shape = { features: 400, chain: true }

const files = (shape: Shape): number => 39 + 4 * shape.features

/** A shape's name: its file count and whether its features chain. */
const shapeName = (shape: Shape): string => `${files(shape)} ${shape.chain ? "chain" : "no-chain"}`

const words = ({ shape, run: ran }: Scenario): ReadonlyArray<string> => [
  ...shapeName(shape).split(" "),
  ran.type,
  ...(ran.type === "sweep" ? [ran.scope] : [ran.edit, ran.cache]),
]

const nameOf = (scenario: Scenario): string => words(scenario).join(" ")

/** The agreed targets: today's 674 s sweep five times faster, under 6 GB across processes. */
const targetOf = (shape: Shape, ran: Scenario["run"]): Target | undefined => {
  if (ran.type === "sweep") {
    if (ran.scope === "bench" && shape.features === small.features) {
      return { seconds: 10 }
    }
    if (ran.scope === "all" && shape.features === large.features) {
      return { seconds: 674 / 5, gigabytes: 6 }
    }
    return undefined
  }
  if (ran.edit === "leaf") {
    return { seconds: 2 }
  }
  if (ran.edit === "money") {
    return { seconds: ran.cache === "cold" ? 10 : 3 }
  }
  return undefined
}

const matrix: ReadonlyArray<Scenario> = [small, large].flatMap((size) =>
  [true, false].flatMap((chain) => {
    const shape = { features: size.features, chain }
    const runs: ReadonlyArray<Scenario["run"]> = [
      { type: "sweep", scope: "bench" },
      { type: "sweep", scope: "all" },
      ...(size === large
        ? (["leaf", "five", "money"] as const).flatMap((edit) =>
            (["cold", "warm"] as const).map((cache) => ({ type: "change", edit, cache }) as const),
          )
        : []),
    ]
    return runs.map((ran) => {
      const target = targetOf(shape, ran)
      return target === undefined ? { shape, run: ran } : { shape, run: ran, target }
    })
  }),
)

/** The features an edit touches: one in the middle, or five spread across the corpus. */
const editedFeatures = (edit: Edit, shape: Shape): ReadonlyArray<number> =>
  edit === "money"
    ? []
    : edit === "leaf"
      ? [Math.floor(shape.features / 2)]
      : Array.from({ length: 5 }, (_, index) => Math.floor((shape.features * (2 * index + 1)) / 10))

const replaceOnce = (path: string, from: string, to: string): void => {
  const text = readFileSync(path, "utf8")
  if (text.split(from).length !== 2) {
    throw new Error(`the bench expects ${JSON.stringify(from)} once in ${path}`)
  }
  writeFileSync(path, text.replace(from, to))
}

/** Make `edit` in the working tree, uncommitted: a comment beside an optional field. */
const makeEdit = (root: string, edit: Edit, shape: Shape): void => {
  if (edit === "money") {
    replaceOnce(
      join(root, "packages/core/src/money.ts"),
      "  readonly precision?: number\n",
      "  readonly precision?: number // edited\n",
    )
    return
  }
  for (const index of editedFeatures(edit, shape)) {
    const feature = `feature-${String(index).padStart(2, "0")}`
    replaceOnce(
      join(root, "packages", feature, "src/model.ts"),
      "  readonly memo?: string\n",
      "  readonly memo?: string // edited\n",
    )
  }
}

/** A copy of the corpus in `shape`, committed on `main` in a new repository. */
const copyOf = (corpus: string, shape: Shape): string => {
  // `tmpdir()` can be a symlink, as on macOS; git names the repository by its real path.
  const root = realpathSync(mkdtempSync(join(tmpdir(), "whittle-bench-")))
  for (const name of handWritten) {
    cpSync(join(corpus, "packages", name), join(root, "packages", name), { recursive: true })
  }
  cpSync(join(corpus, "tsconfig.json"), join(root, "tsconfig.json"))
  writeFileSync(join(root, ".gitignore"), ".whittle/\n")
  writeFeatures(root, shape)
  git(root, "init", "--quiet", "--initial-branch=main")
  git(root, "add", "--all")
  git(root, "commit", "--quiet", "--no-verify", "-m", "the corpus")
  return root
}

/** Every process below `pid`, and `pid` itself, from `/proc`; just `pid` where there is none. */
const family = (pid: number): ReadonlyArray<number> => {
  let entries: ReadonlyArray<string>
  try {
    entries = readdirSync("/proc").filter((entry) => /^\d+$/.test(entry))
  } catch {
    return [pid]
  }
  const parents = new Map<number, number>()
  for (const entry of entries) {
    try {
      // The command name, in parentheses, can hold spaces; the parent follows the state after it.
      const stat = readFileSync(`/proc/${entry}/stat`, "utf8")
      const parent = Number(stat.slice(stat.lastIndexOf(")") + 2).split(" ")[1])
      parents.set(Number(entry), parent)
    } catch {
      // The process ended while it was read.
    }
  }
  const found = [pid]
  for (let index = 0; index < found.length; index++) {
    for (const [child, parent] of parents) {
      if (parent === found[index]) {
        found.push(child)
      }
    }
  }
  return found
}

/** Resident memory of `pids` together, in bytes, from `/proc`; 0 where there is none. */
const resident = (pids: ReadonlyArray<number>): number =>
  pids.reduce((total, pid) => {
    try {
      const status = readFileSync(`/proc/${pid}/status`, "utf8")
      const kilobytes = /^VmRSS:\s+(\d+) kB$/m.exec(status)?.[1]
      return total + (kilobytes === undefined ? 0 : Number(kilobytes) * 1024)
    } catch {
      return total
    }
  }, 0)

/**
 * Time `job` in a process of its own, so every run starts cold as the command line does. Peak
 * memory is the larger of the process's own peak and what `/proc` shows for it and every process
 * it started, sampled while it runs.
 */
const measure = (job: Job): Promise<Measured> =>
  new Promise((resolve, reject) => {
    const child = fork(import.meta.filename, ["--job", JSON.stringify(job)], { env: gitEnv() })
    let peak = 0
    const sample = setInterval(() => {
      if (child.pid !== undefined) {
        peak = Math.max(peak, resident(family(child.pid)))
      }
    }, 100)
    let reported: Reported | undefined
    child.on("message", (message) => {
      if (isReported(message)) {
        reported = message
      }
    })
    child.on("error", reject)
    child.on("exit", (code) => {
      clearInterval(sample)
      if (code !== 0 || reported === undefined) {
        reject(new Error(`the bench's run of ${JSON.stringify(job)} exited with ${code}`))
        return
      }
      const { ownBytes, ...rest } = reported
      resolve({ ...rest, bytes: Math.max(peak, ownBytes) })
    })
  })

/** Run one job, in the process `measure` started, and report to it. */
const runJob = async (job: Job): Promise<void> => {
  const loaded = await corpusConfig()
  const config = { ...loaded, root: job.root }
  const scope: Scope =
    job.scope === "bench"
      ? corpusScope(config)
      : job.scope === "all"
        ? { type: "all" }
        : { type: "change", base: "main" }
  const started = performance.now()
  // `run` may hand back its results or a promise of them; awaiting either works.
  const { results } = await Promise.resolve(run(config, { scope, cache: job.cache }))
  const seconds = (performance.now() - started) / 1000
  process.send?.(
    {
      mutations: results.length,
      cached: results.filter((result) => result.cached).length,
      seconds,
      ownBytes: process.resourceUsage().maxRSS * 1024,
    } satisfies Reported,
    // The channel to the parent would keep this process alive.
    () => process.disconnect?.(),
  )
}

const pad = (text: string, width: number): string => text.padEnd(width)

const report = (scenario: Scenario, measured: Measured): string => {
  const { target } = scenario
  const gigabytes = measured.bytes / 1024 ** 3
  const met =
    target === undefined
      ? ""
      : measured.seconds < target.seconds &&
          (target.gigabytes === undefined || gigabytes < target.gigabytes)
        ? "met"
        : "MISSED"
  const wanted =
    target === undefined
      ? ""
      : `< ${target.seconds.toFixed(target.seconds % 1 === 0 ? 0 : 1)}s${target.gigabytes === undefined ? "" : `, < ${target.gigabytes} GB`}`
  return [
    pad(nameOf(scenario), 32),
    pad(`${measured.mutations} mutations`, 16),
    pad(`${measured.cached} cached`, 12),
    pad(`${measured.seconds.toFixed(1)}s`, 9),
    pad(`${gigabytes.toFixed(2)} GB`, 10),
    pad(wanted, 18),
    met,
  ]
    .join(" ")
    .trimEnd()
}

/** One after another, never together: a measurement shares the machine with nothing else. */
const inTurn = <T>(items: ReadonlyArray<T>, step: (item: T) => Promise<void>): Promise<void> =>
  items.reduce<Promise<void>>(
    (previous, item) => previous.then(() => step(item)),
    Promise.resolve(),
  )

/** Run the scenarios of one shape on a copy of the corpus in it, printing each as it ends. */
const benchShape = (corpus: string, shape: Shape, scenarios: ReadonlyArray<Scenario>) => {
  const root = copyOf(corpus, shape)
  /** The edit the working tree holds, and whether its cache has been written. */
  let state: { readonly edit: Edit; readonly warm: boolean } | undefined
  const prepare = async (edit: Edit, cache: Cache): Promise<void> => {
    if (state?.edit !== edit || cache === "cold") {
      // A clean tree, with no cache, and the edit made afresh.
      git(root, "checkout", "--quiet", "-B", "change", "main")
      git(root, "reset", "--quiet", "--hard")
      git(root, "clean", "--quiet", "-fdx")
      makeEdit(root, edit, shape)
      state = { edit, warm: false }
    }
    if (cache === "warm" && !state.warm) {
      // Write the cache a warm run reads; this run is not reported.
      await measure({ root, scope: "change", cache: true })
    }
    state = { edit, warm: true }
  }
  const step = async (scenario: Scenario): Promise<void> => {
    const ran = scenario.run
    if (ran.type === "change") {
      await prepare(ran.edit, ran.cache)
    }
    const measured = await measure(
      ran.type === "sweep"
        ? { root, scope: ran.scope, cache: false }
        : { root, scope: "change", cache: true },
    )
    process.stdout.write(`${report(scenario, measured)}\n`)
  }
  return inTurn(scenarios, step).finally(() => rmSync(root, { recursive: true, force: true }))
}

/** Run `scenarios`, one copy of the corpus per shape. */
const bench = async (scenarios: ReadonlyArray<Scenario>): Promise<void> => {
  const { root: corpus } = await corpusConfig()
  const shapes = [...new Map(scenarios.map(({ shape }) => [shapeName(shape), shape])).values()]
  await inTurn(shapes, (shape) =>
    benchShape(
      corpus,
      shape,
      scenarios.filter((scenario) => shapeName(scenario.shape) === shapeName(shape)),
    ),
  )
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  if (args[0] === "--job" && args[1] !== undefined) {
    await runJob(JSON.parse(args[1]))
  } else if (args[0] === "--list") {
    process.stdout.write(`${matrix.map(nameOf).join("\n")}\n`)
  } else {
    const chosen = matrix.filter((scenario) => args.every((word) => words(scenario).includes(word)))
    if (chosen.length === 0) {
      throw new Error(`no scenario has every word of ${args.join(" ")}; see --list`)
    }
    await bench(chosen)
  }
}
