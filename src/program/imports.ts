/**
 * The program's import graph, read backwards: which files import a file, directly or through
 * others. A file that references a declaration imports the file declaring it, through a barrel
 * or not, so every file a mutation can affect is in its file's reverse import closure. A verdict
 * keyed on that closure is reused only while nothing that could reach the declaration changed,
 * and the closure is found without a single reference search.
 *
 * The edges are the module resolutions the program itself made, so they agree with the checker.
 * A file that is not a module, or that augments the global scope, is reached without an import:
 * its closure is every file of the program.
 */
import { type Project, ts } from "ts-morph"

/**
 * The program's resolutions, which TypeScript keeps but does not declare. When a version lacks
 * them, every file's closure is the whole program: slower to key, never wrong.
 */
type WithResolutions = {
  readonly forEachResolvedModule?: (
    callback: (resolution: ts.ResolvedModuleWithFailedLookupLocations) => void,
    file: ts.SourceFile,
  ) => void
}

const globalAugmentation = /\bdeclare\s+global\b/

/** Each file of the program, an absolute path, with its reverse import closure, itself first. */
export const createImports = (project: Project): ((file: string) => ReadonlyArray<string>) => {
  const program: ts.Program & WithResolutions = project.getProgram().compilerObject
  const files = program.getSourceFiles().map((sourceFile) => sourceFile.fileName)
  const importers = new Map<string, Set<string>>()
  const global = new Set<string>()
  const { forEachResolvedModule } = program
  for (const sourceFile of program.getSourceFiles()) {
    if (!ts.isExternalModule(sourceFile) || globalAugmentation.test(sourceFile.text)) {
      global.add(sourceFile.fileName)
    }
    forEachResolvedModule?.call(
      program,
      ({ resolvedModule }) => {
        const imported =
          resolvedModule === undefined
            ? undefined
            : program.getSourceFile(resolvedModule.resolvedFileName)?.fileName
        if (imported !== undefined && imported !== sourceFile.fileName) {
          const found = importers.get(imported) ?? new Set()
          found.add(sourceFile.fileName)
          importers.set(imported, found)
        }
      },
      sourceFile,
    )
  }
  const known = new Map<string, ReadonlyArray<string>>()
  return (file) => {
    const cached = known.get(file)
    if (cached !== undefined) {
      return cached
    }
    const closure =
      forEachResolvedModule === undefined || global.has(file)
        ? [file, ...files.filter((other) => other !== file)]
        : walk(file, importers)
    known.set(file, closure)
    return closure
  }
}

/** `file` and every file that imports it, directly or through others. */
const walk = (file: string, importers: ReadonlyMap<string, ReadonlySet<string>>): Array<string> => {
  const seen = new Set([file])
  const queue = [file]
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    for (const importer of importers.get(next) ?? []) {
      if (!seen.has(importer)) {
        seen.add(importer)
        queue.push(importer)
      }
    }
  }
  return [...seen]
}
