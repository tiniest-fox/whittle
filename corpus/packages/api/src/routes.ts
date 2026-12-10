import { type Category, categoryLabel, type Product, search, firstQuery } from "@corpus/catalog"
import {
  type CarrierCode,
  carrierFor,
  describeCarrier,
  lastEvent,
  type Shipment,
  whereNow,
} from "@corpus/shipping"
import { advance, canCancel, type Order } from "@corpus/orders"
import { type Payment, paymentLabel, refund, rounding } from "@corpus/billing"
import { prefixOf, parseId } from "@corpus/core"
import { checkout } from "#/checkout.ts"
import { renderEvent, renderLabel, renderTotal } from "#/render.ts"
import { CheckoutRequest, type Track } from "#/requests.ts"

export type Route =
  | { readonly path: "/checkout"; readonly body: unknown }
  | { readonly path: "/track"; readonly body: Track }
  | { readonly path: "/search"; readonly text: string }

export const handle = (
  route: Route,
  catalog: ReadonlyMap<string, Product>,
  shipments: ReadonlyMap<string, Shipment>,
): string => {
  switch (route.path) {
    case "/checkout": {
      const request = CheckoutRequest.parse(route.body)
      if (request === undefined) {
        return "bad request"
      }
      const result = checkout(request, catalog, { method: "card", last4: "4242" }, 1)
      return result.ok ? renderTotal(result.value.gross) : result.error
    }
    case "/track": {
      const shipment = shipments.get(route.body.shipment)
      if (shipment === undefined) {
        return "unknown shipment"
      }
      return route.body.verbose === true ? renderEvent(lastEvent(shipment)) : whereNow(shipment)
    }
    case "/search":
      return search([...catalog.values()], firstQuery(route.text))
        .map((product) => product.name)
        .join("\n")
  }
}

export const nextStatus = (order: Order): string => advance(order.status)

export const cancellable = (order: Order): boolean =>
  order.status !== "cancelled" && canCancel(order.status)

export const describe = (category: Category): string => categoryLabel(category)

export const labelFor = (line1: string, city: string): string => renderLabel({ line1, city })

export const idPrefix = (raw: string): string => prefixOf(parseId(raw) ?? "", "-")

export const cardLabel = (): string =>
  paymentLabel({ method: "card", last4: String(rounding("down", 4242.4)) })

export const carrierText = (code: CarrierCode): string =>
  describeCarrier(carrierFor(code) ?? { type: "Pickup", store: "front desk" })

export const refundText = (payment: Payment): string => {
  const refunded = refund(payment)
  return refunded.ok ? refunded.value : (refunded.error ?? "unknown")
}
