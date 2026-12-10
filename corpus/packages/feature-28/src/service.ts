import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise27 } from "@corpus/feature-27"
import type { Item28, Summary28 } from "#/model.ts"

export const summarise28 = (items: ReadonlyArray<Item28>): Summary28 => ({
  items,
  source: null,
})

export const total28 = (items: ReadonlyArray<Item28>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line28 = (item: Item28): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count28 = (items: ReadonlyArray<Item28>): number => items.length + summarise27([]).items.length

export const orders28 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next28 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped28 = (shipment: Shipment, item: Item28): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted28 = (item: Item28): string => {
  const result = quote({ weightGrams: 7250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product28 = (product: Product): string => truncate(describeProduct(product), 38, undefined)

export const invoice28 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced28 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
