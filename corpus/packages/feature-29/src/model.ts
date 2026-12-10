import type { Money, OrderId } from "@corpus/core"
import type { Priced } from "@corpus/orders"
import type { Address, Carrier } from "@corpus/shipping"

export interface Item29 {
  readonly order: OrderId
  readonly total: Money
  readonly to: Address
  readonly carrier: Carrier
  readonly memo?: string
  readonly rank: number | null
}

export type Summary29 = { readonly items: ReadonlyArray<Item29>; readonly source: Priced | null }
