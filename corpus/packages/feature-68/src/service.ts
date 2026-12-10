import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise67 } from "@corpus/feature-67"
import type { Item68, Summary68 } from "#/model.ts"

export const summarise68 = (items: ReadonlyArray<Item68>): Summary68 => ({
  items,
  source: null,
})

export const total68 = (items: ReadonlyArray<Item68>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line68 = (item: Item68): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count68 = (items: ReadonlyArray<Item68>): number => items.length + summarise67([]).items.length

export const orders68 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next68 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped68 = (shipment: Shipment, item: Item68): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted68 = (item: Item68): string => {
  const result = quote({ weightGrams: 17250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product68 = (product: Product): string => truncate(describeProduct(product), 78, undefined)

export const invoice68 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced68 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
