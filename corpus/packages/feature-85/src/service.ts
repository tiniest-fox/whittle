import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise84 } from "@corpus/feature-84"
import type { Item85, Summary85 } from "#/model.ts"

export const summarise85 = (items: ReadonlyArray<Item85>): Summary85 => ({
  items,
  source: null,
})

export const total85 = (items: ReadonlyArray<Item85>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line85 = (item: Item85): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count85 = (items: ReadonlyArray<Item85>): number => items.length + summarise84([]).items.length

export const orders85 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next85 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped85 = (shipment: Shipment, item: Item85): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted85 = (item: Item85): string => {
  const result = quote({ weightGrams: 21500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product85 = (product: Product): string => truncate(describeProduct(product), 95, undefined)

export const invoice85 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced85 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
