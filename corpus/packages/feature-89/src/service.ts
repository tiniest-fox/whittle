import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise88 } from "@corpus/feature-88"
import type { Item89, Summary89 } from "#/model.ts"

export const summarise89 = (items: ReadonlyArray<Item89>): Summary89 => ({
  items,
  source: null,
})

export const total89 = (items: ReadonlyArray<Item89>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line89 = (item: Item89): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count89 = (items: ReadonlyArray<Item89>): number => items.length + summarise88([]).items.length

export const orders89 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next89 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped89 = (shipment: Shipment, item: Item89): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted89 = (item: Item89): string => {
  const result = quote({ weightGrams: 22500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product89 = (product: Product): string => truncate(describeProduct(product), 99, undefined)

export const invoice89 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced89 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
