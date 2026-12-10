/**
 * Every mutation of the declarations a change touched in one file: the core's on its functions
 * and written object types, and each plugin's own. Each still names the nodes whose references
 * decide what it reaches; `withReach` turns those into the files it affects.
 */
import type { Node, Project, SourceFile } from "ts-morph"
import type { LineRange } from "../model/change.ts"
import type { ErrorChannel, Mutation } from "../model/mutation.ts"
import { fieldMutations } from "./fields.ts"
import { functionMutations } from "./functions.ts"
import type { Plugin, PluginMutation } from "./plugin.ts"
import { functionsOf, objectTypesOf, touches } from "./targets.ts"

export const generate = (
  project: Project,
  sourceFile: SourceFile,
  lines: ReadonlyArray<LineRange> | "all",
  options: {
    readonly errorChannels: ReadonlyArray<ErrorChannel>
    readonly plugins: ReadonlyArray<Plugin>
    /** Handed to each plugin: the files a node's references fall in. */
    readonly referencingFiles: (node: Node) => ReadonlyArray<string>
  },
): Array<PluginMutation> => {
  const touched = touches(lines)
  const core = [
    ...functionsOf(sourceFile)
      .filter((target) => touched(target.node))
      .flatMap((target) => functionMutations(target, options.errorChannels)),
    ...objectTypesOf(sourceFile).filter(touched).flatMap(fieldMutations),
  ]
  const { referencingFiles } = options
  const own = options.plugins.flatMap((plugin) =>
    plugin.mutations({ project, sourceFile, touched, referencingFiles }),
  )
  return [...core, ...own]
}

/** A mutation of `file` with the files it affects: its own, and those its references reach. */
export const withReach = (
  file: string,
  mutation: PluginMutation,
  reach: (node: Node) => ReadonlyArray<string>,
): Mutation => {
  const files = new Set<string>([file])
  for (const node of mutation.references) {
    for (const path of reach(node)) {
      files.add(path)
    }
  }
  const { references: _references, ...rest } = mutation
  return { ...rest, file, affects: [...files].toSorted() }
}
