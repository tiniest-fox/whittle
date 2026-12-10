export type Address = {
  readonly line1: string
  readonly line2?: string
  readonly city: string
  readonly postcode: string | null
  readonly country: string
  /** Kept for the label printer; nothing reads it here. */
  readonly instructions: string | undefined
}

export const oneLine = (address: Address): string =>
  [address.line1, address.line2, address.city, address.postcode ?? "", address.country]
    .filter((part) => part !== undefined && part !== "")
    .join(", ")

export const sameCountry = (left: Address, right: Address): boolean =>
  left.country === right.country

export const address = (line1: string, city: string, country: string): Address => ({
  line1,
  city,
  postcode: null,
  country,
  instructions: undefined,
})

/** A label's text; only `Printable` names `title`, so removing it breaks neither a read nor a write. */
export type Label = { readonly title: string; readonly barcode: string }

export type Printable = Pick<Label, "title">
