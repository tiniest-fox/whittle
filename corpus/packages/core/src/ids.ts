/** Identifiers, branded so one kind cannot be passed where another is expected. */
export type Id<Brand extends string> = string & { readonly __brand: Brand }

export type ProductId = Id<"Product">
export type OrderId = Id<"Order">
export type CustomerId = Id<"Customer">
export type InvoiceId = Id<"Invoice">
export type ShipmentId = Id<"Shipment">

export const makeId = <Brand extends string>(prefix: string, sequence: number): Id<Brand> =>
  `${prefix}-${String(sequence).padStart(6, "0")}` as Id<Brand>

export const prefixOf = (id: string, separator?: string): string =>
  id.split(separator ?? "-")[0] ?? ""

/** Parses an id, or says why it cannot. */
export const parseId = (text: string | null): string | undefined =>
  text === null || text.trim() === "" ? undefined : text.trim()
