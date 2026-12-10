/**
 * A small `no-unnecessary-condition`: the checks on `null` and `undefined` that a value's type
 * says can never be true. Run before and after a mutation, what is new names the dead branch the
 * narrowing exposed. It covers optional chaining, `??` and `??=`, comparisons with `null` or
 * `undefined`, and `typeof x === "undefined"`; truthiness is left out as too noisy.
 */
import { Node, type Project, SyntaxKind, ts, type SourceFile, type Type } from "ts-morph"
import type { DeadBranch } from "../model/verdict.ts"

/** Whether a type could hold `null` or `undefined`, or says too little to tell. */
const nullishFlags =
  ts.TypeFlags.Null |
  ts.TypeFlags.Undefined |
  ts.TypeFlags.Void |
  ts.TypeFlags.Any |
  ts.TypeFlags.Unknown |
  ts.TypeFlags.Never |
  ts.TypeFlags.TypeParameter |
  ts.TypeFlags.Index |
  ts.TypeFlags.IndexedAccess |
  ts.TypeFlags.Conditional

const may = (type: Type, flags: number): boolean =>
  type.isUnion()
    ? type.getUnionTypes().some((member) => may(member, flags))
    : (type.getFlags() & flags) !== 0

const mayBeNullish = (type: Type): boolean => may(type, nullishFlags)

const unknowable = nullishFlags & ~(ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void)

const isNullLiteral = (node: Node): boolean => node.getKind() === SyntaxKind.NullKeyword
const isUndefinedLiteral = (node: Node): boolean =>
  Node.isIdentifier(node) && node.getText() === "undefined"

/** Why a comparison with `null` or `undefined` can never be true, if it cannot. */
const comparison = (node: Node): string | undefined => {
  if (!Node.isBinaryExpression(node)) {
    return undefined
  }
  const operator = node.getOperatorToken().getKind()
  const loose =
    operator === SyntaxKind.EqualsEqualsToken || operator === SyntaxKind.ExclamationEqualsToken
  const strict =
    operator === SyntaxKind.EqualsEqualsEqualsToken ||
    operator === SyntaxKind.ExclamationEqualsEqualsToken
  if (!loose && !strict) {
    return undefined
  }
  const [left, right] = [node.getLeft(), node.getRight()]
  const literal = [left, right].find((side) => isNullLiteral(side) || isUndefinedLiteral(side))
  const other = literal === left ? right : left
  if (literal === undefined) {
    const typeofSide = [left, right].find((side) => Node.isTypeOfExpression(side))
    const text = typeofSide === left ? right.getText() : left.getText()
    return typeofSide !== undefined &&
      Node.isTypeOfExpression(typeofSide) &&
      /^["'`]undefined["'`]$/.test(text) &&
      !may(
        typeofSide.getExpression().getType(),
        ts.TypeFlags.Undefined | ts.TypeFlags.Void | unknowable,
      )
      ? "the value is never undefined"
      : undefined
  }
  const type = other.getType()
  const wanted = loose
    ? nullishFlags
    : isNullLiteral(literal)
      ? ts.TypeFlags.Null | unknowable
      : ts.TypeFlags.Undefined | ts.TypeFlags.Void | unknowable
  return may(type, wanted)
    ? undefined
    : `the value is never ${loose ? "null or undefined" : literal.getText()}`
}

const reasonOf = (node: Node): string | undefined => {
  if (
    (Node.isPropertyAccessExpression(node) ||
      Node.isElementAccessExpression(node) ||
      Node.isCallExpression(node)) &&
    node.hasQuestionDotToken() &&
    !mayBeNullish(node.getExpression().getType())
  ) {
    return "optional chaining on a value never null or undefined"
  }
  if (Node.isBinaryExpression(node)) {
    const operator = node.getOperatorToken().getKind()
    if (
      (operator === SyntaxKind.QuestionQuestionToken ||
        operator === SyntaxKind.QuestionQuestionEqualsToken) &&
      !mayBeNullish(node.getLeft().getType())
    ) {
      return "`??` on a value never null or undefined"
    }
  }
  return comparison(node)
}

/** Every unnecessary condition in a file, or in the part of it from `start` to `end`. */
const deadBranches = (
  sourceFile: SourceFile,
  range?: { readonly start: number; readonly end: number },
): Array<DeadBranch> => {
  const found: Array<DeadBranch> = []
  sourceFile.forEachDescendant((node, traversal) => {
    if (range !== undefined && (node.getEnd() < range.start || node.getStart() > range.end)) {
      traversal.skip()
      return
    }
    const reason = reasonOf(node)
    if (reason !== undefined) {
      found.push({
        file: sourceFile.getFilePath(),
        line: node.getStartLineNumber(),
        text: node.getText(),
        reason,
      })
    }
  })
  return found
}

/** Every unnecessary condition in a file of the program; none when the program lacks it. */
export const deadBranchesIn = (project: Project, file: string): Array<DeadBranch> => {
  const sourceFile = project.getSourceFile(file)
  return sourceFile === undefined ? [] : deadBranches(sourceFile)
}
