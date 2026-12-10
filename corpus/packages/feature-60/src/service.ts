import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise59 } from "@corpus/feature-59"
import type { Item60, Summary60 } from "#/model.ts"

export const summarise60 = (items: ReadonlyArray<Item60>): Summary60 => ({
  items,
  source: null,
})

export const total60 = (items: ReadonlyArray<Item60>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line60 = (item: Item60): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count60 = (items: ReadonlyArray<Item60>): number => items.length + summarise59([]).items.length

export const orders60 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next60 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped60 = (shipment: Shipment, item: Item60): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted60 = (item: Item60): string => {
  const result = quote({ weightGrams: 15250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product60 = (product: Product): string => truncate(describeProduct(product), 70, undefined)

export const invoice60 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced60 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
