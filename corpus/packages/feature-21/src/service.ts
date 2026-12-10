import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise20 } from "@corpus/feature-20"
import type { Item21, Summary21 } from "#/model.ts"

export const summarise21 = (items: ReadonlyArray<Item21>): Summary21 => ({
  items,
  source: null,
})

export const total21 = (items: ReadonlyArray<Item21>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line21 = (item: Item21): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count21 = (items: ReadonlyArray<Item21>): number => items.length + summarise20([]).items.length

export const orders21 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next21 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped21 = (shipment: Shipment, item: Item21): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted21 = (item: Item21): string => {
  const result = quote({ weightGrams: 5500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product21 = (product: Product): string => truncate(describeProduct(product), 31, undefined)

export const invoice21 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced21 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
