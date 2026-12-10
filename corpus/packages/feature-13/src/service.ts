import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise12 } from "@corpus/feature-12"
import type { Item13, Summary13 } from "#/model.ts"

export const summarise13 = (items: ReadonlyArray<Item13>): Summary13 => ({
  items,
  source: null,
})

export const total13 = (items: ReadonlyArray<Item13>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line13 = (item: Item13): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count13 = (items: ReadonlyArray<Item13>): number => items.length + summarise12([]).items.length

export const orders13 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next13 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped13 = (shipment: Shipment, item: Item13): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted13 = (item: Item13): string => {
  const result = quote({ weightGrams: 3500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product13 = (product: Product): string => truncate(describeProduct(product), 23, undefined)

export const invoice13 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced13 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
