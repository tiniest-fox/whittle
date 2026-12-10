import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise32 } from "@corpus/feature-32"
import type { Item33, Summary33 } from "#/model.ts"

export const summarise33 = (items: ReadonlyArray<Item33>): Summary33 => ({
  items,
  source: null,
})

export const total33 = (items: ReadonlyArray<Item33>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line33 = (item: Item33): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count33 = (items: ReadonlyArray<Item33>): number => items.length + summarise32([]).items.length

export const orders33 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next33 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped33 = (shipment: Shipment, item: Item33): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted33 = (item: Item33): string => {
  const result = quote({ weightGrams: 8500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product33 = (product: Product): string => truncate(describeProduct(product), 43, undefined)

export const invoice33 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced33 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
