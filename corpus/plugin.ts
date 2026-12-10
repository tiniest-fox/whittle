/**
 * The corpus's own transformation, `F`: in a `schema.struct({ ... })`, a field wrapped in
 * `schema.optional(x)` becomes `x`, so the type the schema parses to no longer allows
 * `undefined` there. It reaches what the schema reaches: the variable holding it, and what is
 * built from that.
 */
import { Node, type Plugin, type PluginMutation } from "../src/index.ts"

/** Whether a call's callee is `name` or ends in `.name`. */
const calls = (
  node: Node | undefined,
  name: string,
): node is Node & { getArguments(): Array<Node> } =>
  Node.isCallExpression(node) && node.getExpression().getText().split(".").at(-1) === name

export const requiredFields: Plugin = {
  name: "required-fields",
  mutations: ({ sourceFile, touched }) =>
    sourceFile.getVariableStatements().flatMap((statement) =>
      statement.getDeclarations().flatMap((declaration): Array<PluginMutation> => {
        const struct = declaration.getInitializer()
        if (!calls(struct, "struct")) {
          return []
        }
        const shape = struct.getArguments()[0]
        if (!Node.isObjectLiteralExpression(shape)) {
          return []
        }
        return shape.getProperties().flatMap((property): Array<PluginMutation> => {
          if (!Node.isPropertyAssignment(property) || !touched(property)) {
            return []
          }
          const value = property.getInitializer()
          const inner = calls(value, "optional") ? value.getArguments()[0] : undefined
          if (value === undefined || inner === undefined) {
            return []
          }
          return [
            {
              kind: "F",
              target: declaration.getName(),
              label: `require ${property.getName()}`,
              edit: { start: value.getStart(), end: value.getEnd(), text: inner.getText() },
              own: undefined,
              removesField: false,
              references: [declaration.getNameNode()],
            },
          ]
        })
      }),
    ),
}
