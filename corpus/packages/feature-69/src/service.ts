import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise68 } from "@corpus/feature-68"
import type { Item69, Summary69 } from "#/model.ts"

export const summarise69 = (items: ReadonlyArray<Item69>): Summary69 => ({
  items,
  source: null,
})

export const total69 = (items: ReadonlyArray<Item69>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line69 = (item: Item69): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count69 = (items: ReadonlyArray<Item69>): number => items.length + summarise68([]).items.length

export const orders69 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next69 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped69 = (shipment: Shipment, item: Item69): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted69 = (item: Item69): string => {
  const result = quote({ weightGrams: 17500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product69 = (product: Product): string => truncate(describeProduct(product), 79, undefined)

export const invoice69 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced69 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
