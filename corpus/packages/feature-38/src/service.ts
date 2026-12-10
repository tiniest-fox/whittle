import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise37 } from "@corpus/feature-37"
import type { Item38, Summary38 } from "#/model.ts"

export const summarise38 = (items: ReadonlyArray<Item38>): Summary38 => ({
  items,
  source: null,
})

export const total38 = (items: ReadonlyArray<Item38>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line38 = (item: Item38): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count38 = (items: ReadonlyArray<Item38>): number => items.length + summarise37([]).items.length

export const orders38 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next38 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped38 = (shipment: Shipment, item: Item38): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted38 = (item: Item38): string => {
  const result = quote({ weightGrams: 9750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product38 = (product: Product): string => truncate(describeProduct(product), 48, undefined)

export const invoice38 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced38 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
