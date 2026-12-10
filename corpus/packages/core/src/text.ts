export const pad = (text: string, width: number, fill?: string): string =>
  text.padEnd(width, fill ?? " ")

export const truncate = (text: string, limit: number, ellipsis: string | undefined): string =>
  text.length <= limit ? text : `${text.slice(0, limit)}${ellipsis ?? "…"}`

export const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

export const plural = (count: number, word: string, many?: string): string =>
  count === 1 ? word : (many ?? `${word}s`)

export const joinWords = (words: ReadonlyArray<string>, last: "and" | "or" = "and"): string =>
  words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} ${last} ${words.at(-1) ?? ""}`
