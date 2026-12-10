import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise54 } from "@corpus/feature-54"
import type { Item55, Summary55 } from "#/model.ts"

export const summarise55 = (items: ReadonlyArray<Item55>): Summary55 => ({
  items,
  source: null,
})

export const total55 = (items: ReadonlyArray<Item55>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line55 = (item: Item55): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count55 = (items: ReadonlyArray<Item55>): number => items.length + summarise54([]).items.length

export const orders55 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next55 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped55 = (shipment: Shipment, item: Item55): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted55 = (item: Item55): string => {
  const result = quote({ weightGrams: 14000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product55 = (product: Product): string => truncate(describeProduct(product), 65, undefined)

export const invoice55 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced55 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
