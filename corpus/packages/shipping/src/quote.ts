import { err, money, type Money, ok, type Result } from "@corpus/core"
import type { Address } from "#/address.ts"
import { type Carrier, isExpress } from "#/carrier.ts"

export type Parcel = { readonly weightGrams: number; readonly fragile?: boolean }

export const quote = (
  parcel: Parcel,
  to: Address,
  carrier: Carrier,
): Result<Money, "Overweight" | "NoRoute" | "Fragile"> => {
  if (parcel.weightGrams > 30_000) {
    return err("Overweight")
  }
  if (to.country === "AQ") {
    return err("NoRoute")
  }
  const base = 4 + parcel.weightGrams / 1000
  return ok(money(isExpress(carrier) ? base * 2 : base, "EUR"))
}

export const cheapest = (quotes: ReadonlyArray<Money>): Money | undefined =>
  quotes.reduce<Money | undefined>(
    (best, next) => (best === undefined || next.amount < best.amount ? next : best),
    undefined,
  )
