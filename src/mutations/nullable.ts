/** P1, for a parameter and a property alike: drop `?` with `undefined`, or `null`, from one. */
import type { Node, TypeNode } from "ts-morph"
import type { Edit } from "../model/mutation.ts"
import { type Nullish, nullishesOf, withoutNullish } from "./type-text.ts"

/**
 * Each P1 narrowing of a name written with a type, `?` or not, that allows `undefined` or
 * `null`. The edit runs from the end of the name to the end of the type, `?` and colon included.
 */
export const nullableNarrowings = (
  name: Node,
  typeNode: TypeNode,
  optional: boolean,
): Array<{ readonly label: string; readonly edit: Edit }> => {
  const text = name.getText()
  const nullishes = nullishesOf(typeNode)
  const edit = (leaveOut: Nullish, keepOptional: boolean): Edit => ({
    start: name.getEnd(),
    end: typeNode.getEnd(),
    text: `${keepOptional ? "?" : ""}: ${withoutNullish(typeNode, leaveOut)}`,
  })
  const narrowings = []
  if (optional || nullishes.includes("undefined")) {
    const label = optional ? `make ${text} required` : `drop undefined from ${text}`
    narrowings.push({ label, edit: edit("undefined", false) })
  }
  if (nullishes.includes("null")) {
    narrowings.push({ label: `drop null from ${text}`, edit: edit("null", optional) })
  }
  return narrowings
}
