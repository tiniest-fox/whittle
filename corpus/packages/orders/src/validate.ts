import { err, ok, type Result } from "@corpus/core"
import type { Draft } from "#/order.ts"

export type DraftError = "Empty" | "TooMany" | "BadQuantity" | "UnknownCoupon"

export const validate = (
  draft: Draft,
  coupons: ReadonlySet<string>,
): Result<Draft, "Empty" | "TooMany" | "BadQuantity" | "UnknownCoupon"> => {
  if (draft.lines.length === 0) {
    return err("Empty")
  }
  if (draft.lines.some((line) => line.quantity <= 0)) {
    return err("BadQuantity")
  }
  if (draft.coupon !== undefined && !coupons.has(draft.coupon)) {
    return err("UnknownCoupon")
  }
  return ok(draft)
}

export const describeError = (error: DraftError): string =>
  error === "Empty" ? "add something first" : error
