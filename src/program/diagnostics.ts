/**
 * The program's type errors in a file, and the baseline of each file before any mutation: its
 * own errors and dead branches, worked out once each.
 */
import { ts, type Project } from "ts-morph"
import type { DeadBranch, Diagnostic } from "../model/verdict.ts"
import { deadBranchesIn } from "./dead-branches.ts"

/** The syntactic and semantic errors of one file, as the program stands now. */
export const diagnosticsOf = (project: Project, file: string): Array<Diagnostic> => {
  const program = project.getProgram().compilerObject
  const sourceFile = program.getSourceFile(file)
  if (sourceFile === undefined) {
    return []
  }
  return [
    ...program.getSyntacticDiagnostics(sourceFile),
    ...program.getSemanticDiagnostics(sourceFile),
  ].map((diagnostic) => {
    const start = diagnostic.start ?? 0
    return {
      file,
      start,
      line: sourceFile.getLineAndCharacterOfPosition(start).line + 1,
      code: diagnostic.code,
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
    }
  })
}

/** A file's errors and dead branches in the unmutated program. */
type Baseline = (file: string) => {
  readonly errors: ReadonlyArray<Diagnostic>
  readonly dead: ReadonlyArray<DeadBranch>
}

/** Each file's baseline, worked out the first time it is asked for; ask before any edit. */
export const createBaseline = (project: Project): Baseline => {
  const known = new Map<string, ReturnType<Baseline>>()
  return (file) => {
    const found = known.get(file) ?? {
      errors: diagnosticsOf(project, file),
      dead: deadBranchesIn(project, file),
    }
    known.set(file, found)
    return found
  }
}
