import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise60 } from "@corpus/feature-60"
import type { Item61, Summary61 } from "#/model.ts"

export const summarise61 = (items: ReadonlyArray<Item61>): Summary61 => ({
  items,
  source: null,
})

export const total61 = (items: ReadonlyArray<Item61>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line61 = (item: Item61): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count61 = (items: ReadonlyArray<Item61>): number => items.length + summarise60([]).items.length

export const orders61 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next61 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped61 = (shipment: Shipment, item: Item61): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted61 = (item: Item61): string => {
  const result = quote({ weightGrams: 15500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product61 = (product: Product): string => truncate(describeProduct(product), 71, undefined)

export const invoice61 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced61 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
