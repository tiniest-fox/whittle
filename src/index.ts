/** The public API: re-exports only. */
export { type Config, type UserConfig, defineConfig, loadConfig } from "./io/config.ts"
export { formatReport } from "./io/report.ts"
export type { Scope } from "./model/change.ts"
export type { Edit, ErrorChannel, Mutation, MutationKind } from "./model/mutation.ts"
export type { Result } from "./model/result.ts"
export type { DeadBranch, FieldUse, Outcome, Verdict } from "./model/verdict.ts"
export type { Plugin, PluginContext, PluginMutation } from "./mutations/plugin.ts"
export { type RunOptions, run } from "./run.ts"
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
