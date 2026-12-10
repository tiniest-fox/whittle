import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise90 } from "@corpus/feature-90"
import type { Item91, Summary91 } from "#/model.ts"

export const summarise91 = (items: ReadonlyArray<Item91>): Summary91 => ({
  items,
  source: null,
})

export const total91 = (items: ReadonlyArray<Item91>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line91 = (item: Item91): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count91 = (items: ReadonlyArray<Item91>): number => items.length + summarise90([]).items.length

export const orders91 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next91 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped91 = (shipment: Shipment, item: Item91): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted91 = (item: Item91): string => {
  const result = quote({ weightGrams: 23000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product91 = (product: Product): string => truncate(describeProduct(product), 101, undefined)

export const invoice91 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced91 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
