import type { CustomerId, OrderId } from "@corpus/core"
import { withNote } from "#/line.ts"
import { type Order, place } from "#/order.ts"
import { canCancel } from "#/status.ts"

const order: Order = place(
  "o" as OrderId,
  { customer: "c" as CustomerId, lines: [] },
  { epochMillis: 0 },
)
export const ref = order.internalRef
export const cancellable = canCancel("shipped")
export const noted = order.lines[0] === undefined ? undefined : withNote(order.lines[0])
