/**
 * The narrowings of a function's signature: P1 and P2 on its parameters, and the guards B and
 * P4 on its return type.
 */
import { Node, type ParameterDeclaration, type TypeNode } from "ts-morph"
import {
  discriminantOf,
  literalText,
  membersOf,
  type Nullish,
  nullishesOf,
  nullishOf,
  withoutMembers,
  withoutNullish,
} from "../type-text.ts"
import type { Edit, ErrorChannel, MutationKind, PluginMutation } from "../types.ts"

/** A function the core narrows: its name, the node holding its signature and whether it is exported. */
export type FunctionTarget = {
  readonly name: Node
  readonly signature: Node & {
    getParameters(): Array<ParameterDeclaration>
    getReturnTypeNode(): TypeNode | undefined
  }
  readonly exported: boolean
}

/** A union of more members than this is not split by P2: one mutation each would cost too much. */
const widestUnion = 12

/** One narrowing of a target's signature; its reach is found from the function's name. */
const mutationOf = (
  target: FunctionTarget,
  kind: MutationKind,
  label: string,
  edit: Edit,
  own: "own" | "none",
): PluginMutation => ({
  kind,
  target: target.name.getText(),
  label,
  edit,
  own:
    own === "own"
      ? { start: target.signature.getStart(), end: target.signature.getEnd() }
      : undefined,
  removesField: false,
  references: [target.name],
})

/** P1: drop `?` with `undefined`, or `null`, from each parameter that allows one. */
const optionalParameters = (target: FunctionTarget): Array<PluginMutation> =>
  target.signature.getParameters().flatMap((parameter) => {
    const typeNode = parameter.getTypeNode()
    if (typeNode === undefined || parameter.hasInitializer()) {
      return []
    }
    const nameNode = parameter.getNameNode()
    const name = nameNode.getText()
    const nullishes = nullishesOf(typeNode)
    // The edit runs from the end of the name to the end of the type, `?` and colon included.
    const edit = (leaveOut: Nullish, optional: string): Edit => ({
      start: nameNode.getEnd(),
      end: typeNode.getEnd(),
      text: `${optional}: ${withoutNullish(typeNode, leaveOut)}`,
    })
    const optional = parameter.hasQuestionToken()
    const mutations: Array<PluginMutation> = []
    if (optional || nullishes.includes("undefined")) {
      const label = optional ? `make ${name} required` : `drop undefined from ${name}`
      mutations.push(mutationOf(target, "P1", label, edit("undefined", ""), "own"))
    }
    if (nullishes.includes("null")) {
      const label = `drop null from ${name}`
      mutations.push(mutationOf(target, "P1", label, edit("null", optional ? "?" : ""), "own"))
    }
    return mutations
  })

/** The text that leaves one member out of a named union, by its literal or its discriminant. */
const namedMembers = (
  parameter: ParameterDeclaration,
  typeNode: TypeNode,
): ReadonlyArray<string> => {
  const type = typeNode.getType()
  const members = type.isUnion()
    ? type.getUnionTypes().filter((member) => !member.isNull() && !member.isUndefined())
    : []
  if (members.length < 2 || members.length > widestUnion || type.isBoolean()) {
    return []
  }
  const literals = members.map(literalText)
  if (literals.every((literal) => literal !== undefined)) {
    return literals
  }
  const discriminant = discriminantOf(members, parameter)
  return discriminant === undefined
    ? []
    : discriminant.literals.map((literal) => `{ readonly ${discriminant.name}: ${literal} }`)
}

/** P2: drop one member of each exported function's parameter union, written or named. */
const unionParameters = (target: FunctionTarget): Array<PluginMutation> =>
  target.signature.getParameters().flatMap((parameter) => {
    const typeNode = parameter.getTypeNode()
    if (typeNode === undefined) {
      return []
    }
    const name = parameter.getNameNode().getText()
    const span = { start: typeNode.getStart(), end: typeNode.getEnd() }
    const written = membersOf(typeNode).filter((member) => nullishOf(member) === undefined)
    if (written.length > 1 && written.length <= widestUnion) {
      return written.map((dropped) => {
        const text = withoutMembers(typeNode, (member) => member === dropped)
        return mutationOf(
          target,
          "P2",
          `drop ${dropped.getText()} from ${name}`,
          { ...span, text },
          "own",
        )
      })
    }
    if (written.length !== 1) {
      return []
    }
    return namedMembers(parameter, typeNode).map((member) => {
      const text = `Exclude<${typeNode.getText()}, ${member}>`
      return mutationOf(target, "P2", `drop ${member} from ${name}`, { ...span, text }, "own")
    })
  })

/** P4 and B: drop `undefined` or `null` from the return type, or one error from its error channel. */
const returns = (
  target: FunctionTarget,
  channels: ReadonlyArray<ErrorChannel>,
): Array<PluginMutation> => {
  const returned = target.signature.getReturnTypeNode()
  if (returned === undefined) {
    return []
  }
  const span = { start: returned.getStart(), end: returned.getEnd() }
  const nullable = membersOf(returned).flatMap((member) => {
    const nullish = nullishOf(member)
    const text = withoutMembers(returned, (other) => other === member)
    return nullish === undefined
      ? []
      : [
          mutationOf(
            target,
            "P4",
            `drop ${nullish} from the return type`,
            { ...span, text },
            "none",
          ),
        ]
  })
  const errors = errorMembers(returned, channels).map((dropped) =>
    mutationOf(target, "B", `drop the error ${dropped.member.getText()}`, dropped.edit, "none"),
  )
  return nullable.concat(errors)
}

/** The members of a return type's error channel, each with the edit that drops it. */
const errorMembers = (returned: TypeNode, channels: ReadonlyArray<ErrorChannel>) => {
  if (!Node.isTypeReference(returned)) {
    return []
  }
  const name = returned.getTypeName().getText().split(".").at(-1)
  const channel = channels.find((candidate) => candidate.type === name)
  const argument = channel === undefined ? undefined : returned.getTypeArguments()[channel.argument]
  if (argument === undefined) {
    return []
  }
  const members = membersOf(argument)
  return members.length < 2
    ? []
    : members.map((member) => ({
        member,
        edit: {
          start: argument.getStart(),
          end: argument.getEnd(),
          text: withoutMembers(argument, (other) => other === member),
        },
      }))
}

export const functionMutations = (
  target: FunctionTarget,
  channels: ReadonlyArray<ErrorChannel>,
): Array<PluginMutation> => [
  ...optionalParameters(target),
  ...(target.exported ? unionParameters(target) : []),
  ...returns(target, channels),
]
