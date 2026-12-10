/**
 * The public API, and its only entry point: re-exports only, grouped by who uses them.
 *
 * - **config**: what a project's `whittle.config.ts` imports.
 * - **plugin**: what a plugin, a project's own transformations, is handed and returns.
 * - **engine**: running whittle from code, and what a run hands back.
 */

// config
export { type Config, type UserConfig, defineConfig } from "./io/config.ts"
export type { ErrorChannel } from "./model/mutation.ts"

// plugin
export type { Plugin, PluginContext, PluginMutation } from "./mutations/plugin.ts"
export type { Edit, Mutation, MutationKind } from "./model/mutation.ts"
/** ts-morph, as the core uses it, so a plugin reads the same nodes without a copy of its own. */
export {
  type CallExpression,
  Node,
  Project,
  type PropertyAssignment,
  type SourceFile,
  SyntaxKind,
  ts,
  type VariableStatement,
} from "ts-morph"

// engine
export { type RunOptions, run } from "./run.ts"
export { loadConfig } from "./io/config.ts"
export type { Scope } from "./model/change.ts"
export type { Result } from "./model/result.ts"
export type { Broken, DeadBranch, FieldUse, Outcome, Verdict } from "./model/verdict.ts"
export { formatReport } from "./io/report.ts"
