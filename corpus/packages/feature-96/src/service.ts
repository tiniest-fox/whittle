import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise95 } from "@corpus/feature-95"
import type { Item96, Summary96 } from "#/model.ts"

export const summarise96 = (items: ReadonlyArray<Item96>): Summary96 => ({
  items,
  source: null,
})

export const total96 = (items: ReadonlyArray<Item96>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line96 = (item: Item96): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count96 = (items: ReadonlyArray<Item96>): number => items.length + summarise95([]).items.length

export const orders96 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next96 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped96 = (shipment: Shipment, item: Item96): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted96 = (item: Item96): string => {
  const result = quote({ weightGrams: 24250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product96 = (product: Product): string => truncate(describeProduct(product), 106, undefined)

export const invoice96 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced96 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
