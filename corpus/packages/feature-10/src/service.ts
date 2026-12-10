import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise9 } from "@corpus/feature-09"
import type { Item10, Summary10 } from "#/model.ts"

export const summarise10 = (items: ReadonlyArray<Item10>): Summary10 => ({
  items,
  source: null,
})

export const total10 = (items: ReadonlyArray<Item10>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line10 = (item: Item10): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count10 = (items: ReadonlyArray<Item10>): number => items.length + summarise9([]).items.length

export const orders10 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next10 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped10 = (shipment: Shipment, item: Item10): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted10 = (item: Item10): string => {
  const result = quote({ weightGrams: 2750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product10 = (product: Product): string => truncate(describeProduct(product), 20, undefined)

export const invoice10 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced10 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
