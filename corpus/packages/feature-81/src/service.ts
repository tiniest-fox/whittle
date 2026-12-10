import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise80 } from "@corpus/feature-80"
import type { Item81, Summary81 } from "#/model.ts"

export const summarise81 = (items: ReadonlyArray<Item81>): Summary81 => ({
  items,
  source: null,
})

export const total81 = (items: ReadonlyArray<Item81>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line81 = (item: Item81): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count81 = (items: ReadonlyArray<Item81>): number => items.length + summarise80([]).items.length

export const orders81 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next81 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped81 = (shipment: Shipment, item: Item81): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted81 = (item: Item81): string => {
  const result = quote({ weightGrams: 20500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product81 = (product: Product): string => truncate(describeProduct(product), 91, undefined)

export const invoice81 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced81 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
