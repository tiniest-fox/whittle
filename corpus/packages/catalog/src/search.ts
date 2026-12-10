import { slug } from "@corpus/core"
import type { Category } from "#/category.ts"
import type { Product } from "#/product.ts"

export type Query = {
  readonly text: string
  readonly category?: Category["kind"]
  readonly limit?: number
  readonly cursor: string | null
}

export const matches = (product: Product, text: string, caseSensitive?: boolean): boolean =>
  caseSensitive === true
    ? product.name.includes(text)
    : product.name.toLowerCase().includes(text.toLowerCase())

export const search = (products: ReadonlyArray<Product>, query: Query): ReadonlyArray<Product> =>
  products.filter((product) => matches(product, query.text)).slice(0, query.limit ?? 20)

export const nextCursor = (results: ReadonlyArray<Product>): string | null =>
  results.length === 0 ? null : slug(results.at(-1)?.name ?? "")

export const firstQuery = (text: string): Query => ({ text, cursor: null })
