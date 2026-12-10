import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise16 } from "@corpus/feature-16"
import type { Item17, Summary17 } from "#/model.ts"

export const summarise17 = (items: ReadonlyArray<Item17>): Summary17 => ({
  items,
  source: null,
})

export const total17 = (items: ReadonlyArray<Item17>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line17 = (item: Item17): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count17 = (items: ReadonlyArray<Item17>): number => items.length + summarise16([]).items.length

export const orders17 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next17 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped17 = (shipment: Shipment, item: Item17): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted17 = (item: Item17): string => {
  const result = quote({ weightGrams: 4500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product17 = (product: Product): string => truncate(describeProduct(product), 27, undefined)

export const invoice17 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced17 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
