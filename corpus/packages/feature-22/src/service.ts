import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise21 } from "@corpus/feature-21"
import type { Item22, Summary22 } from "#/model.ts"

export const summarise22 = (items: ReadonlyArray<Item22>): Summary22 => ({
  items,
  source: null,
})

export const total22 = (items: ReadonlyArray<Item22>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line22 = (item: Item22): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count22 = (items: ReadonlyArray<Item22>): number => items.length + summarise21([]).items.length

export const orders22 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next22 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped22 = (shipment: Shipment, item: Item22): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted22 = (item: Item22): string => {
  const result = quote({ weightGrams: 5750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product22 = (product: Product): string => truncate(describeProduct(product), 32, undefined)

export const invoice22 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced22 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
