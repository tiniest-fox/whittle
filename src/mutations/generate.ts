/**
 * Every mutation of the declarations a change touched in one file: the core's on its functions
 * and written object types, and each plugin's own.
 */
import { Node, type Project, type SourceFile } from "ts-morph"
import type { LineRange } from "../changed.ts"
import { fieldMutations } from "../mutations/fields.ts"
import { type FunctionTarget, functionMutations } from "../mutations/functions.ts"
import { referencingFiles } from "../references.ts"
import type { ErrorChannel, Mutation, Plugin, PluginMutation } from "../types.ts"

/** The top-level functions of a file: declarations, and constants holding an arrow or a function. */
const functionsOf = (sourceFile: SourceFile): Array<FunctionTarget & { readonly node: Node }> => [
  ...sourceFile.getFunctions().flatMap((declaration) => {
    const name = declaration.getNameNode()
    return name === undefined
      ? []
      : [{ name, signature: declaration, exported: declaration.isExported(), node: declaration }]
  }),
  ...sourceFile.getVariableStatements().flatMap((statement) =>
    statement.getDeclarations().flatMap((declaration) => {
      const initializer = declaration.getInitializer()
      return initializer !== undefined &&
        (Node.isArrowFunction(initializer) || Node.isFunctionExpression(initializer))
        ? [
            {
              name: declaration.getNameNode(),
              signature: initializer,
              exported: statement.isExported(),
              node: statement,
            },
          ]
        : []
    }),
  ),
]

/** Whether a node's lines meet any of the changed ranges; every node meets `"all"`. */
export const touches =
  (lines: ReadonlyArray<LineRange> | "all") =>
  (node: Node): boolean =>
    lines === "all" ||
    lines.some(
      (range) => node.getStartLineNumber() <= range.end && range.start <= node.getEndLineNumber(),
    )

const resolved = (
  file: string,
  mutation: PluginMutation,
  affects: Map<Node, ReadonlyArray<string>>,
): Mutation => {
  const files = new Set<string>([file])
  for (const node of mutation.references) {
    const found = affects.get(node) ?? referencingFiles(node)
    affects.set(node, found)
    for (const path of found) {
      files.add(path)
    }
  }
  const { references: _references, ...rest } = mutation
  return { ...rest, file, affects: [...files].toSorted() }
}

export const generate = (
  project: Project,
  sourceFile: SourceFile,
  lines: ReadonlyArray<LineRange> | "all",
  options: {
    readonly errorChannels: ReadonlyArray<ErrorChannel>
    readonly plugins: ReadonlyArray<Plugin>
  },
): Array<Mutation> => {
  const touched = touches(lines)
  const core = [
    ...functionsOf(sourceFile)
      .filter((target) => touched(target.node))
      .flatMap((target) => functionMutations(target, options.errorChannels)),
    ...[...sourceFile.getInterfaces(), ...sourceFile.getTypeAliases()]
      .filter(touched)
      .flatMap(fieldMutations),
  ]
  const own = options.plugins.flatMap((plugin) =>
    plugin.mutations({ project, sourceFile, touched, referencingFiles }),
  )
  const affects = new Map<Node, ReadonlyArray<string>>()
  const file = sourceFile.getFilePath()
  return [...core, ...own].map((mutation) => resolved(file, mutation, affects))
}
