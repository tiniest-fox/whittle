/**
 * Which files a narrowing can affect: those that reference the narrowed declaration, and, a few
 * hops out, those that reference a top-level declaration built from it, such as
 * `type Checkout = Infer<typeof CheckoutRequest>` or a function taking a `Checkout`.
 *
 * Checking only these, rather than every file that imports the declaration's file, keeps one
 * mutation near a second; a barrel export would otherwise pull in most of a workspace. An error
 * that lands in a file reaching the type by none of these paths, such as a plain structural
 * assignment, is missed, and the mutation reads as surviving.
 *
 * Each search runs TypeScript's own find-all-references on the ts-morph program and its checker,
 * the ones the run type-checks with, rather than through the language service, which would
 * build a second program and checker of the whole workspace. Every search is made once a run,
 * however many mutations reach the same name, so reach has to be worked out before any edit.
 */
import { Node, type SourceFile, ts } from "ts-morph"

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

/** What one search found: the files its references sit in, and the declarations holding them. */
type Found = { readonly files: ReadonlyArray<string>; readonly holders: ReadonlyArray<Node> }

/** A reference, as TypeScript's find-all-references reports it. */
type Reference = {
  readonly fileName: string
  readonly textSpan: ts.TextSpan
  readonly isDefinition?: boolean
}

/**
 * TypeScript's find-all-references over a program, the function its language service wraps.
 * It is internal to TypeScript, so it is looked up rather than imported; ts-morph pins the
 * TypeScript it bundles, and the language service is used if a later one drops it.
 */
type FindReferencedSymbols = (
  program: ts.Program,
  cancellationToken: ts.CancellationToken,
  sourceFiles: ReadonlyArray<ts.SourceFile>,
  sourceFile: ts.SourceFile,
  position: number,
) =>
  | ReadonlyArray<{
      readonly definition: { readonly kind: ts.ScriptElementKind }
      readonly references: ReadonlyArray<Reference>
    }>
  | undefined

/** Whether a value looked up in TypeScript's internals is a function, taken to have its shape. */
const isFindReferencedSymbols = (value: unknown): value is FindReferencedSymbols =>
  typeof value === "function"

const findReferencedSymbols = ((): FindReferencedSymbols | undefined => {
  const namespace: unknown = Reflect.get(ts, "FindAllReferences")
  const found: unknown =
    typeof namespace === "object" && namespace !== null
      ? Reflect.get(namespace, "findReferencedSymbols")
      : undefined
  return isFindReferencedSymbols(found) ? found : undefined
})()

/** The checker's methods that print a type, symbol or signature into a writer for display. */
const printers = new Set(["writeType", "writeSymbol", "writeSignature", "writeTypePredicate"])

const printsNothing = (): void => undefined

const neverCancelled: ts.CancellationToken = {
  isCancellationRequested: () => false,
  throwIfCancellationRequested: () => undefined,
}

/**
 * `program` with a checker made for searching. Find-all-references maps every import in the
 * program to its module again on every search, which is most of a search's cost, so each module
 * specifier is resolved once: a checker's answer cannot change while the program does not. It
 * also prints every definition's type for an editor to show, which nothing here reads, so its
 * printers write nothing; the kind it reports, which decides whether an alias's own entry counts
 * as a reference, is worked out without them.
 */
const forSearching = (program: ts.Program): ts.Program => {
  const checker = program.getTypeChecker()
  const resolved = new Map<ts.Node, ts.Symbol | null>()
  const getSymbolAtLocation = (node: ts.Node): ts.Symbol | undefined => {
    if (!ts.isStringLiteralLike(node)) {
      return checker.getSymbolAtLocation(node)
    }
    const known = resolved.get(node)
    if (known !== undefined) {
      return known ?? undefined
    }
    const symbol = checker.getSymbolAtLocation(node)
    resolved.set(node, symbol ?? null)
    return symbol
  }
  const shared: ts.TypeChecker = new Proxy(checker, {
    get: (target, key) =>
      key === "getSymbolAtLocation"
        ? getSymbolAtLocation
        : // It would hand its callback the checker it wraps; no search is ever cancelled.
          key === "runWithCancellationToken"
          ? <T>(_token: ts.CancellationToken, callback: (checker: ts.TypeChecker) => T): T =>
              callback(shared)
          : typeof key === "string" && printers.has(key)
            ? printsNothing
            : Reflect.get(target, key),
  })
  return new Proxy(program, {
    get: (target, key) => (key === "getTypeChecker" ? () => shared : Reflect.get(target, key)),
  })
}

/**
 * A search for the references of a name outside its own declaration, as the nodes ts-morph's
 * `findReferencesAsNodes` gives: each one's deepest node at the reference's start, and every
 * entry of an alias, such as an import, the definition included.
 */
const createReferencesOf = (): ((name: Node) => ReadonlyArray<Node>) => {
  const programs = new Map<ts.Program, ts.Program>()
  const sourceFiles = new Map<string, SourceFile | undefined>()
  return (name) => {
    if (findReferencedSymbols === undefined) {
      return Node.isReferenceFindable(name) ? name.findReferencesAsNodes() : []
    }
    const project = name.getProject()
    const own = project.getProgram().compilerObject
    const program = programs.get(own) ?? forSearching(own)
    programs.set(own, program)
    const sourceFile = program.getSourceFile(name.getSourceFile().getFilePath())
    if (sourceFile === undefined) {
      return []
    }
    const fileOf = (path: string): SourceFile | undefined => {
      if (!sourceFiles.has(path)) {
        sourceFiles.set(path, project.getSourceFile(path))
      }
      return sourceFiles.get(path)
    }
    const symbols =
      findReferencedSymbols(
        program,
        neverCancelled,
        program.getSourceFiles(),
        sourceFile,
        name.getStart(),
      ) ?? []
    return symbols.flatMap(({ definition, references }) =>
      references.flatMap((reference, index): Array<Node> => {
        const isAlias = definition.kind === ts.ScriptElementKind.alias
        if (!isAlias && reference.isDefinition === true && index === 0) {
          return []
        }
        const node = fileOf(reference.fileName)?.getDescendantAtPos(reference.textSpan.start)
        return node === undefined ? [] : [node]
      }),
    )
  }
}

const search = (name: Node, referencesOf: (name: Node) => ReadonlyArray<Node>): Found => {
  const files = new Set<string>()
  const holders: Array<Node> = []
  for (const reference of referencesOf(name)) {
    files.add(reference.getSourceFile().getFilePath())
    const holder = topLevelOf(reference)
    if (holder !== undefined) {
      holders.push(holder)
    }
  }
  return { files: [...files], holders }
}

/**
 * The files `start` reaches, in at most `hops` searches out from it. `searched` holds every
 * search made so far in the run, by the name searched.
 */
const referencingFiles = (
  start: Node,
  searched: Map<Node, Found>,
  referencesOf: (name: Node) => ReadonlyArray<Node>,
): ReadonlyArray<string> => {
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
      const found = searched.get(name) ?? search(name, referencesOf)
      searched.set(name, found)
      for (const file of found.files) {
        files.add(file)
      }
      for (const holder of found.holders) {
        if (!seen.has(holder)) {
          next.push(holder)
        }
      }
    }
    frontier = next
  }
  return [...files]
}

/**
 * `referencingFiles`, worked out once per node for a run, with each search shared by every node
 * that reaches its name. Every call has to come before the run's first edit: an edit forgets
 * the nodes held here, and changes what a search would find.
 */
export const createReach = (): ((node: Node) => ReadonlyArray<string>) => {
  const known = new Map<Node, ReadonlyArray<string>>()
  const searched = new Map<Node, Found>()
  const referencesOf = createReferencesOf()
  return (node) => {
    const found = known.get(node) ?? referencingFiles(node, searched, referencesOf)
    known.set(node, found)
    return found
  }
}
