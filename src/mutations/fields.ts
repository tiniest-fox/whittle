/**
 * The narrowings of a written object type, an interface or a type alias of a type literal: E
 * removes a field, and P1 drops `?` with `undefined`, or `null`, from one.
 */
import { Node, type PropertySignature } from "ts-morph"
import { nullableNarrowings } from "./nullable.ts"
import type { PluginMutation } from "./plugin.ts"

/** The properties an interface or a type alias writes directly, with the declaration's name. */
export const fieldsOf = (
  declaration: Node,
): { readonly name: Node; readonly properties: ReadonlyArray<PropertySignature> } | undefined => {
  if (Node.isInterfaceDeclaration(declaration)) {
    return { name: declaration.getNameNode(), properties: declaration.getProperties() }
  }
  if (Node.isTypeAliasDeclaration(declaration)) {
    const typeNode = declaration.getTypeNode()
    if (typeNode !== undefined && Node.isTypeLiteral(typeNode)) {
      return { name: declaration.getNameNode(), properties: typeNode.getProperties() }
    }
  }
  return undefined
}

export const fieldMutations = (declaration: Node): Array<PluginMutation> => {
  const fields = fieldsOf(declaration)
  if (fields === undefined) {
    return []
  }
  const target = fields.name.getText()
  return fields.properties.flatMap((property) => {
    const nameNode = property.getNameNode()
    const name = nameNode.getText()
    const references = [nameNode, fields.name]
    const removal: PluginMutation = {
      kind: "E",
      target,
      label: `remove ${name}`,
      edit: { start: property.getStart(), end: property.getEnd(), text: "" },
      own: undefined,
      removesField: true,
      references,
    }
    const typeNode = property.getTypeNode()
    if (typeNode === undefined) {
      return [removal]
    }
    const narrowed = nullableNarrowings(nameNode, typeNode, property.hasQuestionToken()).map(
      ({ label, edit }): PluginMutation => ({
        kind: "P1",
        target,
        label,
        edit,
        own: undefined,
        removesField: false,
        references,
      }),
    )
    return [removal].concat(narrowed)
  })
}
