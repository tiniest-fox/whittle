import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise26 } from "@corpus/feature-26"
import type { Item27, Summary27 } from "#/model.ts"

export const summarise27 = (items: ReadonlyArray<Item27>): Summary27 => ({
  items,
  source: null,
})

export const total27 = (items: ReadonlyArray<Item27>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line27 = (item: Item27): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count27 = (items: ReadonlyArray<Item27>): number => items.length + summarise26([]).items.length

export const orders27 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next27 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped27 = (shipment: Shipment, item: Item27): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted27 = (item: Item27): string => {
  const result = quote({ weightGrams: 7000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product27 = (product: Product): string => truncate(describeProduct(product), 37, undefined)

export const invoice27 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced27 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
