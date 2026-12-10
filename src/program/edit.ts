/** A file's text, and a mutation's edit applied to the program for as long as it is checked. */
import type { Project } from "ts-morph"
import type { Edit } from "../model/mutation.ts"

/** The full text of a file of the program; empty when the program lacks it. */
export const textOf = (project: Project, file: string): string =>
  project.getSourceFile(file)?.getFullText() ?? ""

/** Apply `edit` to `file`, call `during`, and put the file back whatever happens. */
export const withEdit = <T>(project: Project, file: string, edit: Edit, during: () => T): T => {
  const sourceFile = project.getSourceFileOrThrow(file)
  const original = sourceFile.getFullText()
  sourceFile.replaceWithText(original.slice(0, edit.start) + edit.text + original.slice(edit.end))
  try {
    return during()
  } finally {
    sourceFile.replaceWithText(original)
  }
}
