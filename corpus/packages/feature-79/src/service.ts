import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise78 } from "@corpus/feature-78"
import type { Item79, Summary79 } from "#/model.ts"

export const summarise79 = (items: ReadonlyArray<Item79>): Summary79 => ({
  items,
  source: null,
})

export const total79 = (items: ReadonlyArray<Item79>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line79 = (item: Item79): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count79 = (items: ReadonlyArray<Item79>): number => items.length + summarise78([]).items.length

export const orders79 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next79 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped79 = (shipment: Shipment, item: Item79): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted79 = (item: Item79): string => {
  const result = quote({ weightGrams: 20000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product79 = (product: Product): string => truncate(describeProduct(product), 89, undefined)

export const invoice79 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced79 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
