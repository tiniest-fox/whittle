import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise38 } from "@corpus/feature-38"
import type { Item39, Summary39 } from "#/model.ts"

export const summarise39 = (items: ReadonlyArray<Item39>): Summary39 => ({
  items,
  source: null,
})

export const total39 = (items: ReadonlyArray<Item39>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line39 = (item: Item39): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count39 = (items: ReadonlyArray<Item39>): number => items.length + summarise38([]).items.length

export const orders39 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next39 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped39 = (shipment: Shipment, item: Item39): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted39 = (item: Item39): string => {
  const result = quote({ weightGrams: 10000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product39 = (product: Product): string => truncate(describeProduct(product), 49, undefined)

export const invoice39 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced39 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
