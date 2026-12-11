/** The program's type errors in a file, as it stands now: unmutated, or with an edit applied. */
import { ts, type Project } from "ts-morph"
import type { Diagnostic } from "../model/verdict.ts"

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
