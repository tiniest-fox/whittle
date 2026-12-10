/** Reading and rewriting the text of a written type: its union members, nullish or not. */
import { Node, SyntaxKind, type Type, type TypeNode } from "ts-morph"

export type Nullish = "null" | "undefined"

/** The `null` or `undefined` a union member writes, if it is one. */
export const nullishOf = (member: TypeNode): Nullish | undefined => {
  if (member.getKind() === SyntaxKind.UndefinedKeyword) {
    return "undefined"
  }
  if (Node.isLiteralTypeNode(member) && member.getLiteral().getKind() === SyntaxKind.NullKeyword) {
    return "null"
  }
  return undefined
}

/** A written type's union members, unwrapping parentheses; one member when it is no union. */
export const membersOf = (node: TypeNode): ReadonlyArray<TypeNode> => {
  const inner = Node.isParenthesizedTypeNode(node) ? node.getTypeNode() : node
  return Node.isUnionTypeNode(inner) ? inner.getTypeNodes() : [node]
}

/** The text of a union with the given members left out, parenthesized where it needs to be. */
export const withoutMembers = (node: TypeNode, leaveOut: (member: TypeNode) => boolean): string => {
  const kept = membersOf(node).filter((member) => !leaveOut(member))
  if (kept.length === 0) {
    return "never"
  }
  const texts = kept.map((member) =>
    kept.length > 1 && (Node.isFunctionTypeNode(member) || Node.isConditionalTypeNode(member))
      ? `(${member.getText()})`
      : member.getText(),
  )
  const [only] = kept
  return kept.length === 1 && only !== undefined && Node.isFunctionTypeNode(only)
    ? `(${texts.join("")})`
    : texts.join(" | ")
}

/** The literal a type is, as source text: `"Staff"`, `3`; undefined for any other type. */
export const literalText = (type: Type): string | undefined => {
  if (type.isStringLiteral() || type.isNumberLiteral()) {
    return JSON.stringify(type.getLiteralValue())
  }
  if (type.isBooleanLiteral()) {
    return type.getText()
  }
  return undefined
}

/**
 * A property every member of an object union has as a distinct literal, such as `type` in
 * `{ type: "Staff" } | { type: "Participant" }`, with each member's literal.
 */
export const discriminantOf = (
  members: ReadonlyArray<Type>,
  at: Node,
): { readonly name: string; readonly literals: ReadonlyArray<string> } | undefined => {
  const [first] = members
  if (first === undefined || !members.every((member) => member.isObject())) {
    return undefined
  }
  for (const property of first.getProperties()) {
    const name = property.getName()
    const literals = members.map((member) => {
      const symbol = member.getProperty(name)
      return symbol === undefined ? undefined : literalText(symbol.getTypeAtLocation(at))
    })
    const found = literals.filter((literal) => literal !== undefined)
    if (found.length === members.length && new Set(found).size === found.length) {
      return { name, literals: found }
    }
  }
  return undefined
}

/** The nullish values a written type allows, written in it or carried by a type it names. */
export const nullishesOf = (node: TypeNode): ReadonlyArray<Nullish> => {
  const type = node.getType()
  const members = type.isUnion() ? type.getUnionTypes() : [type]
  const written = new Set(membersOf(node).map(nullishOf))
  return (["undefined", "null"] as const).filter(
    (nullish) =>
      written.has(nullish) ||
      members.some((member) => (nullish === "null" ? member.isNull() : member.isUndefined())),
  )
}

/** A written type's text without one nullish value: the member dropped, or the type wrapped in `Exclude`. */
export const withoutNullish = (node: TypeNode, nullish: Nullish): string =>
  membersOf(node).some((member) => nullishOf(member) === nullish)
    ? withoutMembers(node, (member) => nullishOf(member) === nullish)
    : `Exclude<${node.getText()}, ${nullish}>`
