import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise66 } from "@corpus/feature-66"
import type { Item67, Summary67 } from "#/model.ts"

export const summarise67 = (items: ReadonlyArray<Item67>): Summary67 => ({
  items,
  source: null,
})

export const total67 = (items: ReadonlyArray<Item67>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line67 = (item: Item67): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count67 = (items: ReadonlyArray<Item67>): number => items.length + summarise66([]).items.length

export const orders67 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next67 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped67 = (shipment: Shipment, item: Item67): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted67 = (item: Item67): string => {
  const result = quote({ weightGrams: 17000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product67 = (product: Product): string => truncate(describeProduct(product), 77, undefined)

export const invoice67 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced67 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
