import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise44 } from "@corpus/feature-44"
import type { Item45, Summary45 } from "#/model.ts"

export const summarise45 = (items: ReadonlyArray<Item45>): Summary45 => ({
  items,
  source: null,
})

export const total45 = (items: ReadonlyArray<Item45>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line45 = (item: Item45): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count45 = (items: ReadonlyArray<Item45>): number => items.length + summarise44([]).items.length

export const orders45 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next45 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped45 = (shipment: Shipment, item: Item45): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted45 = (item: Item45): string => {
  const result = quote({ weightGrams: 11500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product45 = (product: Product): string => truncate(describeProduct(product), 55, undefined)

export const invoice45 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced45 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
