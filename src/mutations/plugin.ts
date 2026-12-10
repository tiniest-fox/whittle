/** What a plugin, a project's own transformations beside the core's, is handed and returns. */
import type { Node, Project, SourceFile } from "ts-morph"
import type { Mutation } from "../model/mutation.ts"

/** What a plugin is handed for one changed declaration's file. */
export type PluginContext = {
  readonly project: Project
  readonly sourceFile: SourceFile
  /** Whether the change touched a node: whether any of its lines is a changed line. */
  readonly touched: (node: Node) => boolean
  /** The files a node's references fall in, the node's own among them. */
  readonly referencingFiles: (node: Node) => ReadonlyArray<string>
}

/** A mutation without the files it affects, which the core works out from `references`. */
export type PluginMutation = Omit<Mutation, "affects" | "file"> & {
  /** The nodes whose references decide which files the mutation can affect. */
  readonly references: ReadonlyArray<Node>
}

/** A project's own transformations, beside the core's. */
export type Plugin = {
  readonly name: string
  readonly mutations: (context: PluginContext) => ReadonlyArray<PluginMutation>
}
