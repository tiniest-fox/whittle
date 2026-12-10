/**
 * A change to the corpus, scripted so it is the same on every run, for the golden result of a
 * `change` scope. The corpus is copied into a new git repository and committed on `main`; a
 * branch then edits it the ways a real change does: lines added inside declarations, a plugin's
 * field edited, a line only deleted, a test edited, edits left uncommitted, and a new file git
 * does not track.
 */
import { spawnSync } from "node:child_process"
import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

/** One text replacement in one file of the corpus; `from` must occur exactly once. */
type Replace = { readonly file: string; readonly from: string; readonly to: string }

/** Committed on the branch. */
const committed: ReadonlyArray<Replace> = [
  // A line added inside `advance`: it, and nothing else in the file, is touched.
  {
    file: "packages/orders/src/status.ts",
    from: `    case "draft":\n      return "placed"\n`,
    to: `    case "draft":\n      // Placing is the first step.\n      return "placed"\n`,
  },
  // One field of a schema: the plugin's `touched` picks that field alone.
  {
    file: "packages/catalog/src/product.ts",
    from: `  weightGrams: schema.optional(schema.number),\n`,
    to: `  weightGrams: schema.optional(schema.number), // as the supplier sends it\n`,
  },
  // A line only deleted: no line on the new side changed, so nothing is touched.
  {
    file: "packages/billing/src/tax.ts",
    from: `/** A defaulted parameter: the README says it is left alone. */\n`,
    to: "",
  },
]

/** Left in the working tree, uncommitted. */
const uncommitted: ReadonlyArray<Replace> = [
  // A field of a type alias: all of `Address` is touched, so each of its fields is mutated.
  // `line2`'s `?` and its new `undefined` go together, as `make line2 required`.
  {
    file: "packages/shipping/src/address.ts",
    from: `  readonly line2?: string\n`,
    to: `  readonly line2?: string | undefined\n`,
  },
  // A test: checked, never mutated.
  {
    file: "packages/orders/test/orders.test.ts",
    from: `canCancel("shipped")`,
    to: `canCancel("paid")`,
  },
]

/** New files git does not track: every declaration in them is touched. */
const untracked: Readonly<Record<string, string>> = {
  "packages/api/src/greeting.ts": [
    "export const greet = (name?: string): string => `hello ${name ?? 'there'}`",
    "",
    "export const welcome = greet('Ada')",
    "",
  ].join("\n"),
}

/**
 * The environment git sees while the change is made and while whittle diffs it: the runner's
 * own, less every `GIT_` variable, which can point git at another repository or inject config,
 * and with no global or system config, whose settings such as `diff.noprefix` change what
 * `git diff` prints. `undefined` marks a variable to remove.
 */
export const neutralGit = (
  env: Readonly<Record<string, string | undefined>>,
): Readonly<Record<string, string | undefined>> => ({
  ...Object.fromEntries(
    Object.keys(env)
      .filter((name) => name.startsWith("GIT_"))
      .map((name) => [name, undefined]),
  ),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
})

export const gitEnv = (): Record<string, string> =>
  Object.fromEntries(
    Object.entries({ ...process.env, ...neutralGit(process.env) }).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  )

export const git = (root: string, ...args: ReadonlyArray<string>): string => {
  const ran = spawnSync(
    "git",
    ["-c", "user.name=corpus", "-c", "user.email=corpus@example.invalid", ...args],
    {
      cwd: root,
      encoding: "utf8",
      env: gitEnv(),
    },
  )
  if (ran.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${ran.stderr}`)
  }
  return ran.stdout.trim()
}

const apply = (root: string, replaces: ReadonlyArray<Replace>): void => {
  for (const { file, from, to } of replaces) {
    const path = join(root, file)
    const text = readFileSync(path, "utf8")
    if (text.split(from).length !== 2) {
      throw new Error(`the scripted change expects ${JSON.stringify(from)} once in ${file}`)
    }
    writeFileSync(path, text.replace(from, to))
  }
}

/**
 * Copy the corpus at `corpus` into a new repository with the scripted change made, on a branch
 * off `main`. Answers the copy's root, with symlinks resolved as git names it, and the commit
 * `main` points at.
 */
export const changedCopy = (corpus: string): { readonly root: string; readonly main: string } => {
  // `tmpdir()` can be a symlink, as on macOS; git names the repository by its real path.
  const root = realpathSync(mkdtempSync(join(tmpdir(), "whittle-corpus-")))
  cpSync(join(corpus, "packages"), join(root, "packages"), { recursive: true })
  cpSync(join(corpus, "tsconfig.json"), join(root, "tsconfig.json"))
  git(root, "init", "--quiet", "--initial-branch=main")
  git(root, "add", "--all")
  git(root, "commit", "--quiet", "--no-verify", "-m", "the corpus")
  const main = git(root, "rev-parse", "HEAD")
  git(root, "checkout", "--quiet", "-b", "change")
  apply(root, committed)
  git(root, "commit", "--quiet", "--no-verify", "--all", "-m", "the committed part")
  apply(root, uncommitted)
  for (const [file, text] of Object.entries(untracked)) {
    writeFileSync(join(root, file), text)
  }
  return { root, main }
}
