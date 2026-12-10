import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise55 } from "@corpus/feature-55"
import type { Item56, Summary56 } from "#/model.ts"

export const summarise56 = (items: ReadonlyArray<Item56>): Summary56 => ({
  items,
  source: null,
})

export const total56 = (items: ReadonlyArray<Item56>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line56 = (item: Item56): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count56 = (items: ReadonlyArray<Item56>): number => items.length + summarise55([]).items.length

export const orders56 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next56 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped56 = (shipment: Shipment, item: Item56): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted56 = (item: Item56): string => {
  const result = quote({ weightGrams: 14250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product56 = (product: Product): string => truncate(describeProduct(product), 66, undefined)

export const invoice56 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced56 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
