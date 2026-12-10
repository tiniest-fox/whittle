import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise58 } from "@corpus/feature-58"
import type { Item59, Summary59 } from "#/model.ts"

export const summarise59 = (items: ReadonlyArray<Item59>): Summary59 => ({
  items,
  source: null,
})

export const total59 = (items: ReadonlyArray<Item59>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line59 = (item: Item59): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count59 = (items: ReadonlyArray<Item59>): number => items.length + summarise58([]).items.length

export const orders59 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next59 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped59 = (shipment: Shipment, item: Item59): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted59 = (item: Item59): string => {
  const result = quote({ weightGrams: 15000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product59 = (product: Product): string => truncate(describeProduct(product), 69, undefined)

export const invoice59 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced59 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
