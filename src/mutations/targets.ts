/** What the core narrows in a file, and which of it a change touched. */
import { Node, type SourceFile } from "ts-morph"
import type { LineRange } from "../model/change.ts"
import type { FunctionTarget } from "./functions.ts"

/** The top-level functions of a file: declarations, and constants holding an arrow or a function. */
export const functionsOf = (
  sourceFile: SourceFile,
): Array<FunctionTarget & { readonly node: Node }> => [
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

/** The written object types of a file, by declaration: its interfaces and type aliases. */
export const objectTypesOf = (sourceFile: SourceFile): Array<Node> => [
  ...sourceFile.getInterfaces(),
  ...sourceFile.getTypeAliases(),
]

/** Whether a node's lines meet any of the changed ranges; every node meets `"all"`. */
export const touches =
  (lines: ReadonlyArray<LineRange> | "all") =>
  (node: Node): boolean =>
    lines === "all" ||
    lines.some(
      (range) => node.getStartLineNumber() <= range.end && range.start <= node.getEndLineNumber(),
    )
