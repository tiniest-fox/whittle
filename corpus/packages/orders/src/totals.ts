import { type Currency, type Money, sum } from "@corpus/core"
import { lineTotal } from "#/line.ts"
import type { Order } from "#/order.ts"

/** An order with its total worked out: one hop from `Order`. */
export type Priced = Order & { readonly total: Money }

/** Two hops from `Order`. */
export type PricedPage = { readonly items: ReadonlyArray<Priced>; readonly next: string | null }

export const priced = (order: Order, currency: Currency): Priced => ({
  ...order,
  total: sum(order.lines.map(lineTotal), currency),
})

export const page = (orders: ReadonlyArray<Order>, currency: Currency): PricedPage => ({
  items: orders.map((order) => priced(order, currency)),
  next: null,
})

/** Three hops from `Order`. */
export const pageSize = (page: PricedPage): number => page.items.length
