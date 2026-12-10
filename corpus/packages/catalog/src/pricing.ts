import { err, money, type Money, ok, type Result } from "@corpus/core"
import type { Product } from "#/product.ts"

export type PricingError = "NoPrice" | "Discontinued" | "TooHeavy"

export const priceOf = (
  product: Product,
  maxWeight: number,
): Result<Money, "NoPrice" | "TooHeavy" | "Unlisted"> => {
  if (product.priceCents <= 0) {
    return err("NoPrice")
  }
  if (product.weightGrams !== null && product.weightGrams > maxWeight) {
    return err("TooHeavy")
  }
  return ok(money(product.priceCents / 100, "EUR"))
}

export const discount = (price: Money, percent: number | undefined): Money =>
  percent === undefined ? price : { ...price, amount: price.amount * (1 - percent / 100) }

export const tier = (quantity: number): "single" | "pack" | "pallet" =>
  quantity >= 100 ? "pallet" : quantity >= 10 ? "pack" : "single"

export const tierDiscount = (level: "single" | "pack" | "pallet"): number =>
  level === "pallet" ? 15 : level === "pack" ? 5 : 0
