/**
 * The shapes the core and a plugin share. A mutation is one text edit that narrows one type;
 * the core applies it, type-checks the files it can affect and turns what fails into a verdict.
 */
import type { Node, Project, SourceFile } from "ts-morph"

/**
 * Which transformation made a mutation.
 *
 * - `P1` drops `?`, `undefined` or `null` from a parameter or a property.
 * - `P2` drops one member of a parameter's union, on exported functions only.
 * - `E` removes a field from a type.
 * - `F` is a plugin's own narrowing, such as an Effect `Schema.optionalKey` made required.
 * - `B` drops one error from a return type's error channel; a guard.
 * - `P4` drops `undefined` or `null` from a return type; a guard.
 */
export type MutationKind = "P1" | "P2" | "E" | "F" | "B" | "P4"

/** One text edit to one file: the characters from `start` to `end` become `text`. */
export type Edit = {
  readonly start: number
  readonly end: number
  readonly text: string
}

export type Mutation = {
  readonly kind: MutationKind
  /** The file edited, an absolute path. */
  readonly file: string
  /** The declaration narrowed: a function, a type or a schema, by name. */
  readonly target: string
  /** What the edit does, in a few words: `drop null from value`. */
  readonly label: string
  readonly edit: Edit
  /**
   * The function whose parameter is narrowed, from `start` to `end` before the edit. An error
   * inside it is the function's own body breaking, a dead branch, and never a caller. Undefined
   * where any error is a use, as for a field or a return type.
   */
  readonly own: { readonly start: number; readonly end: number } | undefined
  /** Whether it removes a field, so its errors are told apart as read or written-only. */
  readonly removesField: boolean
  /** Every file it can affect, absolute paths, the edited file among them. */
  readonly affects: ReadonlyArray<string>
}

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

/** The generic type named in a return type whose argument is an error channel, for `B`. */
export type ErrorChannel = {
  /** The type's name, the last part of a qualified one: `Result` for `Result.Result<A, E>`. */
  readonly type: string
  /** Which type argument holds the errors, from 0. */
  readonly argument: number
}

export type Config = {
  /** The project root, an absolute path; globs and the cache are relative to it. */
  readonly root: string
  /** The tsconfig whose compiler options the program takes, relative to `root`. */
  readonly tsconfig: string
  /** Compiler options laid over the tsconfig's, as tsconfig JSON. */
  readonly compilerOptions?: Readonly<Record<string, unknown>>
  /** The files in the program, globs relative to `root`. */
  readonly include: ReadonlyArray<string>
  /** Files that are tests, globs relative to `root`. A test is checked but never mutated. */
  readonly tests: ReadonlyArray<string>
  readonly errorChannels?: ReadonlyArray<ErrorChannel>
  readonly plugins?: ReadonlyArray<Plugin>
  /** Where verdicts are cached, relative to `root`. */
  readonly cache?: string
  /** The branch a change is measured from, by merge-base. */
  readonly base?: string
}
