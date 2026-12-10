import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise0 } from "@corpus/feature-00"
import type { Item1, Summary1 } from "#/model.ts"

export const summarise1 = (items: ReadonlyArray<Item1>): Summary1 => ({
  items,
  source: null,
})

export const total1 = (items: ReadonlyArray<Item1>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line1 = (item: Item1): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count1 = (items: ReadonlyArray<Item1>): number => items.length + summarise0([]).items.length

export const orders1 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next1 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped1 = (shipment: Shipment, item: Item1): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted1 = (item: Item1): string => {
  const result = quote({ weightGrams: 500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product1 = (product: Product): string => truncate(describeProduct(product), 11, undefined)

export const invoice1 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced1 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
