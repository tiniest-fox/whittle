import { type Infer, type ProductId, schema } from "@corpus/core"

/** A product as it arrives from the supplier feed. */
export const ProductSchema = schema.struct({
  id: schema.string,
  name: schema.string,
  priceCents: schema.number,
  description: schema.optional(schema.string),
  weightGrams: schema.optional(schema.number),
  discontinued: schema.optional(schema.boolean),
  tags: schema.array(schema.string),
})

export type ProductRecord = Infer<typeof ProductSchema>

export interface Product {
  readonly id: ProductId
  readonly name: string
  readonly priceCents: number
  readonly description?: string
  readonly weightGrams: number | null
  readonly tags: ReadonlyArray<string>
  /** Set by the importer, never read back. */
  readonly importedAt: number
}

export const fromRecord = (record: ProductRecord, importedAt: number): Product => ({
  id: record.id as ProductId,
  name: record.name,
  priceCents: record.priceCents,
  ...(record.description === undefined ? {} : { description: record.description }),
  weightGrams: record.weightGrams ?? null,
  tags: record.tags,
  importedAt,
})

export const isAvailable = (record: ProductRecord): boolean => record.discontinued !== true

export const describeProduct = (product: Product, fallback?: string): string =>
  product.description ?? fallback ?? product.name

/** `depth` is never read by name, only through `keyof`: removing it leaves `??` dead. */
export type Dimensions = { readonly width: number; readonly depth?: number }

export const measure = (dimensions: Dimensions, side: keyof Dimensions): number =>
  dimensions[side] ?? 0
