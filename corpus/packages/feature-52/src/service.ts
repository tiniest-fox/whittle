import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise51 } from "@corpus/feature-51"
import type { Item52, Summary52 } from "#/model.ts"

export const summarise52 = (items: ReadonlyArray<Item52>): Summary52 => ({
  items,
  source: null,
})

export const total52 = (items: ReadonlyArray<Item52>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line52 = (item: Item52): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count52 = (items: ReadonlyArray<Item52>): number => items.length + summarise51([]).items.length

export const orders52 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next52 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped52 = (shipment: Shipment, item: Item52): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted52 = (item: Item52): string => {
  const result = quote({ weightGrams: 13250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product52 = (product: Product): string => truncate(describeProduct(product), 62, undefined)

export const invoice52 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced52 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
