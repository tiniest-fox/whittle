/**
 * The narrowings of a written object type, an interface or a type alias of a type literal: E
 * removes a field, and P1 drops `?` with `undefined`, or `null`, from one.
 */
import { Node, type PropertySignature } from "ts-morph"
import { type Nullish, nullishesOf, withoutNullish } from "../type-text.ts"
import type { PluginMutation } from "../types.ts"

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
    const nullishes = nullishesOf(typeNode)
    const optional = property.hasQuestionToken()
    const narrowed = (leaveOut: Nullish, keepOptional: boolean): PluginMutation => ({
      kind: "P1",
      target,
      label:
        leaveOut === "undefined" && optional
          ? `make ${name} required`
          : `drop ${leaveOut} from ${name}`,
      edit: {
        start: nameNode.getEnd(),
        end: typeNode.getEnd(),
        text: `${keepOptional ? "?" : ""}: ${withoutNullish(typeNode, leaveOut)}`,
      },
      own: undefined,
      removesField: false,
      references,
    })
    const mutations = [removal]
    if (optional || nullishes.includes("undefined")) {
      mutations.push(narrowed("undefined", false))
    }
    if (nullishes.includes("null")) {
      mutations.push(narrowed("null", optional))
    }
    return mutations
  })
}
