import type { Money, OrderId } from "@corpus/core"
import type { Priced } from "@corpus/orders"
import type { Address, Carrier } from "@corpus/shipping"

export interface Item35 {
  readonly order: OrderId
  readonly total: Money
  readonly to: Address
  readonly carrier: Carrier
  readonly memo?: string
  readonly rank: number | null
}

export type Summary35 = { readonly items: ReadonlyArray<Item35>; readonly source: Priced | null }
