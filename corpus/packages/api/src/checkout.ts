import {
  type CustomerId,
  err,
  flatMap,
  getOrElse,
  instant,
  makeId,
  money,
  ok,
  type ProductId,
  type Result,
} from "@corpus/core"
import { invoice, type Invoice, type Payment } from "@corpus/billing"
import { type Product, priceOf, tier, tierDiscount, discount } from "@corpus/catalog"
import { type Order, makeLine, place, priced, validate } from "@corpus/orders"
import { address, quote } from "@corpus/shipping"
import type { Checkout } from "#/requests.ts"

export type CheckoutError = "UnknownProduct" | "Invalid" | "Unpriced" | "Unshippable"

export const checkout = (
  request: Checkout,
  catalog: ReadonlyMap<string, Product>,
  payment: Payment | undefined,
  sequence: number,
): Result<Invoice, CheckoutError> => {
  const products = request.products.map((id) => catalog.get(id))
  if (products.some((product) => product === undefined)) {
    return err("UnknownProduct")
  }
  const lines = products.flatMap((product) => {
    if (product === undefined) {
      return []
    }
    const price = priceOf(product, 20_000)
    const level = tier(request.products.length)
    return price.ok
      ? [makeLine(product.id as ProductId, 1, discount(price.value, tierDiscount(level)))]
      : []
  })
  const draft = {
    customer: request.customer as CustomerId,
    lines,
    ...(request.coupon === undefined ? {} : { coupon: request.coupon }),
  }
  const valid = validate(draft, new Set(["WELCOME"]))
  const shipping = quote({ weightGrams: 500 }, address("1 Main St", "Springfield", "US"), {
    type: "Post",
    code: "dp",
  })
  const placed = flatMap(valid, (checked) =>
    ok(place(makeId("ord", sequence), checked, instant(0))),
  )
  if (!placed.ok) {
    return err("Invalid")
  }
  const shippingCost = getOrElse(shipping, () => money(0, "EUR"))
  const order: Order = placed.value
  const total = priced(order, shippingCost.currency)
  return ok(invoice(makeId("inv", sequence), total, payment))
}

export const isExpress = (request: Checkout): boolean => request.express ?? false
