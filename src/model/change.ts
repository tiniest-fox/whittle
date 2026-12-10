/** What a run mutates: the scope it is asked for, and the lines of each file that selects. */

/** Which declarations to mutate: those a change touched, whole files, or every file. */
export type Scope =
  | { readonly type: "change"; readonly base?: string }
  | { readonly type: "files"; readonly files: ReadonlyArray<string> }
  | { readonly type: "all" }

/** Lines of one file a change touched, `start` to `end` inclusive, from 1. */
export type LineRange = { readonly start: number; readonly end: number }

/** Each touched file, an absolute path, with its touched lines; `"all"` for a new file. */
export type Changed = ReadonlyMap<string, ReadonlyArray<LineRange> | "all">
