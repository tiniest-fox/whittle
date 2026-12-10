import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise49 } from "@corpus/feature-49"
import type { Item50, Summary50 } from "#/model.ts"

export const summarise50 = (items: ReadonlyArray<Item50>): Summary50 => ({
  items,
  source: null,
})

export const total50 = (items: ReadonlyArray<Item50>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line50 = (item: Item50): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count50 = (items: ReadonlyArray<Item50>): number => items.length + summarise49([]).items.length

export const orders50 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next50 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped50 = (shipment: Shipment, item: Item50): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted50 = (item: Item50): string => {
  const result = quote({ weightGrams: 12750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product50 = (product: Product): string => truncate(describeProduct(product), 60, undefined)

export const invoice50 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced50 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
