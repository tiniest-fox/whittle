import type { CustomerId, Instant, OrderId } from "@corpus/core"
import type { Line } from "#/line.ts"
import type { Status } from "#/status.ts"

export interface Order {
  readonly id: OrderId
  readonly customer: CustomerId
  readonly lines: ReadonlyArray<Line>
  readonly status: Status
  readonly placedAt: Instant | null
  /** Written when the order is created; nothing reads it. */
  readonly channel: "web" | "phone"
  /** Read only by a test. */
  readonly internalRef?: string
  readonly coupon?: string | undefined
}

/** What the storefront sends to create an order. */
export type Draft = {
  readonly customer: CustomerId
  readonly lines: ReadonlyArray<Line>
  readonly coupon?: string
}

export const place = (id: OrderId, draft: Draft, at: Instant): Order => ({
  id,
  customer: draft.customer,
  lines: draft.lines,
  status: "placed",
  placedAt: at,
  channel: "web",
  ...(draft.coupon === undefined ? {} : { coupon: draft.coupon }),
})

export const cancel = (order: Order): Order => ({ ...order, status: "cancelled" })

export const placedAt = (order: Order): Instant | null => order.placedAt
