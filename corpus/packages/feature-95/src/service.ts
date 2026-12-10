import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise94 } from "@corpus/feature-94"
import type { Item95, Summary95 } from "#/model.ts"

export const summarise95 = (items: ReadonlyArray<Item95>): Summary95 => ({
  items,
  source: null,
})

export const total95 = (items: ReadonlyArray<Item95>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line95 = (item: Item95): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count95 = (items: ReadonlyArray<Item95>): number => items.length + summarise94([]).items.length

export const orders95 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next95 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped95 = (shipment: Shipment, item: Item95): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted95 = (item: Item95): string => {
  const result = quote({ weightGrams: 24000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product95 = (product: Product): string => truncate(describeProduct(product), 105, undefined)

export const invoice95 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced95 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
