/** More carriers than a union is split for: P2 leaves it alone. */
export type CarrierCode =
  | "ac"
  | "bx"
  | "cl"
  | "dp"
  | "ex"
  | "fd"
  | "gl"
  | "hm"
  | "in"
  | "jt"
  | "kp"
  | "lx"
  | "mz"

export type Carrier =
  | { readonly type: "Courier"; readonly code: CarrierCode; readonly sameDay: boolean }
  | { readonly type: "Post"; readonly code: CarrierCode }
  | { readonly type: "Pickup"; readonly store: string }

export const carrierName = (code: CarrierCode): string => code.toUpperCase()

export const describeCarrier = (carrier: Carrier): string =>
  carrier.type === "Pickup" ? `pickup at ${carrier.store}` : carrierName(carrier.code)

export const isExpress = (carrier: Carrier): boolean =>
  carrier.type === "Courier" && carrier.sameDay
