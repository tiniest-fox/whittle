import { describeProduct, fromRecord, ProductSchema } from "#/product.ts"
import { discount } from "#/pricing.ts"
import { matches, nextCursor } from "#/search.ts"

const record = ProductSchema.parse({ id: "p", name: "Pen", priceCents: 100, tags: [] })
export const product =
  record === undefined ? undefined : fromRecord({ ...record, description: undefined }, 0)
export const described = product === undefined ? "" : describeProduct(product)
export const matched = product === undefined ? false : matches(product, "pen", false)
export const cursor = nextCursor([])
export const full = discount({ amount: 1, currency: "EUR" }, undefined)
