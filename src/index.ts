export { type UserConfig, defineConfig, loadConfig } from "./config.ts"
export type { DeadBranch } from "./dead-branches.ts"
export type { FieldUse, Outcome, Verdict } from "./check.ts"
export { formatReport } from "./report.ts"
export { type Result, type RunOptions, type Scope, run } from "./run.ts"
export type {
  Config,
  Edit,
  ErrorChannel,
  Mutation,
  MutationKind,
  Plugin,
  PluginContext,
  PluginMutation,
} from "./types.ts"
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
