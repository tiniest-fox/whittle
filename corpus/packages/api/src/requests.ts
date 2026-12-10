import { type Infer, schema } from "@corpus/core"

export const CheckoutRequest = schema.struct({
  customer: schema.string,
  products: schema.array(schema.string),
  coupon: schema.optional(schema.string),
  region: schema.optional(schema.literal("eu", "uk", "us")),
  express: schema.optional(schema.boolean),
})

/** One hop from the schema. */
export type Checkout = Infer<typeof CheckoutRequest>

export const TrackRequest = schema.struct({
  shipment: schema.string,
  verbose: schema.optional(schema.boolean),
})

export type Track = Infer<typeof TrackRequest>
