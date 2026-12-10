import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise24 } from "@corpus/feature-24"
import type { Item25, Summary25 } from "#/model.ts"

export const summarise25 = (items: ReadonlyArray<Item25>): Summary25 => ({
  items,
  source: null,
})

export const total25 = (items: ReadonlyArray<Item25>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line25 = (item: Item25): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count25 = (items: ReadonlyArray<Item25>): number => items.length + summarise24([]).items.length

export const orders25 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next25 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped25 = (shipment: Shipment, item: Item25): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted25 = (item: Item25): string => {
  const result = quote({ weightGrams: 6500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product25 = (product: Product): string => truncate(describeProduct(product), 35, undefined)

export const invoice25 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced25 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
