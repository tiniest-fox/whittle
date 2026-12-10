/**
 * Which files a narrowing can affect: those that reference the narrowed declaration, and, a few
 * hops out, those that reference a top-level declaration built from it, such as
 * `type Escalation = typeof EscalationSchema.Type` or a function taking an `Escalation`.
 *
 * Checking only these, rather than every file that imports the declaration's file, keeps one
 * mutation near a second; a barrel export would otherwise pull in most of a workspace. An error
 * that lands in a file reaching the type by none of these paths, such as a plain structural
 * assignment, is missed, and the mutation reads as surviving.
 */
import { Node } from "ts-morph"

/** How many declarations out from the narrowed one the search follows. */
const hops = 3

/** The top-level declaration a reference sits in, if it names one the search can follow. */
const topLevelOf = (node: Node): Node | undefined => {
  const statement = node.getFirstAncestor((ancestor) => Node.isSourceFile(ancestor.getParent()))
  if (statement === undefined) {
    return undefined
  }
  if (Node.isVariableStatement(statement)) {
    const declaration = statement
      .getDeclarations()
      .find(
        (candidate) =>
          candidate.getStart() <= node.getStart() && node.getEnd() <= candidate.getEnd(),
      )
    return declaration?.getNameNode()
  }
  if (
    Node.isFunctionDeclaration(statement) ||
    Node.isTypeAliasDeclaration(statement) ||
    Node.isInterfaceDeclaration(statement) ||
    Node.isClassDeclaration(statement) ||
    Node.isEnumDeclaration(statement)
  ) {
    return statement.getNameNode()
  }
  return undefined
}

/** The identifier to find references of: a declaration's name, or the node itself. */
const nameOf = (node: Node): Node | undefined => {
  if (Node.isIdentifier(node) || Node.isStringLiteral(node)) {
    return node
  }
  if (Node.hasName(node)) {
    return node.getNameNode()
  }
  return undefined
}

export const referencingFiles = (start: Node): ReadonlyArray<string> => {
  const files = new Set<string>([start.getSourceFile().getFilePath()])
  const seen = new Set<Node>()
  let frontier: Array<Node> = [start]
  for (let hop = 0; hop < hops && frontier.length > 0; hop += 1) {
    const next: Array<Node> = []
    for (const node of frontier) {
      const name = nameOf(node)
      if (name === undefined || seen.has(name) || !Node.isReferenceFindable(name)) {
        continue
      }
      seen.add(name)
      for (const reference of name.findReferencesAsNodes()) {
        files.add(reference.getSourceFile().getFilePath())
        const holder = topLevelOf(reference)
        if (holder !== undefined && !seen.has(holder)) {
          next.push(holder)
        }
      }
    }
    frontier = next
  }
  return [...files]
}

/** `referencingFiles`, worked out once per node for a run. */
export const createReach = (): ((node: Node) => ReadonlyArray<string>) => {
  const known = new Map<Node, ReadonlyArray<string>>()
  return (node) => {
    const found = known.get(node) ?? referencingFiles(node)
    known.set(node, found)
    return found
  }
}
