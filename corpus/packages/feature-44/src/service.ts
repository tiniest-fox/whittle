import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise43 } from "@corpus/feature-43"
import type { Item44, Summary44 } from "#/model.ts"

export const summarise44 = (items: ReadonlyArray<Item44>): Summary44 => ({
  items,
  source: null,
})

export const total44 = (items: ReadonlyArray<Item44>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line44 = (item: Item44): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count44 = (items: ReadonlyArray<Item44>): number => items.length + summarise43([]).items.length

export const orders44 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next44 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped44 = (shipment: Shipment, item: Item44): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted44 = (item: Item44): string => {
  const result = quote({ weightGrams: 11250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product44 = (product: Product): string => truncate(describeProduct(product), 54, undefined)

export const invoice44 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced44 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
