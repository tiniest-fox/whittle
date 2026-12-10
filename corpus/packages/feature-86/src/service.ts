import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise85 } from "@corpus/feature-85"
import type { Item86, Summary86 } from "#/model.ts"

export const summarise86 = (items: ReadonlyArray<Item86>): Summary86 => ({
  items,
  source: null,
})

export const total86 = (items: ReadonlyArray<Item86>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line86 = (item: Item86): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count86 = (items: ReadonlyArray<Item86>): number => items.length + summarise85([]).items.length

export const orders86 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next86 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped86 = (shipment: Shipment, item: Item86): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted86 = (item: Item86): string => {
  const result = quote({ weightGrams: 21750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product86 = (product: Product): string => truncate(describeProduct(product), 96, undefined)

export const invoice86 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced86 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
