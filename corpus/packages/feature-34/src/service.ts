import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise33 } from "@corpus/feature-33"
import type { Item34, Summary34 } from "#/model.ts"

export const summarise34 = (items: ReadonlyArray<Item34>): Summary34 => ({
  items,
  source: null,
})

export const total34 = (items: ReadonlyArray<Item34>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line34 = (item: Item34): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count34 = (items: ReadonlyArray<Item34>): number => items.length + summarise33([]).items.length

export const orders34 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next34 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped34 = (shipment: Shipment, item: Item34): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted34 = (item: Item34): string => {
  const result = quote({ weightGrams: 8750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product34 = (product: Product): string => truncate(describeProduct(product), 44, undefined)

export const invoice34 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced34 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
