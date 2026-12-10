import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise79 } from "@corpus/feature-79"
import type { Item80, Summary80 } from "#/model.ts"

export const summarise80 = (items: ReadonlyArray<Item80>): Summary80 => ({
  items,
  source: null,
})

export const total80 = (items: ReadonlyArray<Item80>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line80 = (item: Item80): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count80 = (items: ReadonlyArray<Item80>): number => items.length + summarise79([]).items.length

export const orders80 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next80 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped80 = (shipment: Shipment, item: Item80): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted80 = (item: Item80): string => {
  const result = quote({ weightGrams: 20250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product80 = (product: Product): string => truncate(describeProduct(product), 90, undefined)

export const invoice80 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced80 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
