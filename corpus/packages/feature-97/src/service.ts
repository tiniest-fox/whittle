import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise96 } from "@corpus/feature-96"
import type { Item97, Summary97 } from "#/model.ts"

export const summarise97 = (items: ReadonlyArray<Item97>): Summary97 => ({
  items,
  source: null,
})

export const total97 = (items: ReadonlyArray<Item97>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line97 = (item: Item97): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count97 = (items: ReadonlyArray<Item97>): number => items.length + summarise96([]).items.length

export const orders97 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next97 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped97 = (shipment: Shipment, item: Item97): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted97 = (item: Item97): string => {
  const result = quote({ weightGrams: 24500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product97 = (product: Product): string => truncate(describeProduct(product), 107, undefined)

export const invoice97 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced97 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
