import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise7 } from "@corpus/feature-07"
import type { Item8, Summary8 } from "#/model.ts"

export const summarise8 = (items: ReadonlyArray<Item8>): Summary8 => ({
  items,
  source: null,
})

export const total8 = (items: ReadonlyArray<Item8>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line8 = (item: Item8): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count8 = (items: ReadonlyArray<Item8>): number => items.length + summarise7([]).items.length

export const orders8 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next8 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped8 = (shipment: Shipment, item: Item8): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted8 = (item: Item8): string => {
  const result = quote({ weightGrams: 2250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product8 = (product: Product): string => truncate(describeProduct(product), 18, undefined)

export const invoice8 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced8 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
