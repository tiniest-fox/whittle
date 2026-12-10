import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise30 } from "@corpus/feature-30"
import type { Item31, Summary31 } from "#/model.ts"

export const summarise31 = (items: ReadonlyArray<Item31>): Summary31 => ({
  items,
  source: null,
})

export const total31 = (items: ReadonlyArray<Item31>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line31 = (item: Item31): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count31 = (items: ReadonlyArray<Item31>): number => items.length + summarise30([]).items.length

export const orders31 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next31 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped31 = (shipment: Shipment, item: Item31): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted31 = (item: Item31): string => {
  const result = quote({ weightGrams: 8000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product31 = (product: Product): string => truncate(describeProduct(product), 41, undefined)

export const invoice31 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced31 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
