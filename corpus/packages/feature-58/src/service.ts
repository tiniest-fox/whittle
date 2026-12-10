import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise57 } from "@corpus/feature-57"
import type { Item58, Summary58 } from "#/model.ts"

export const summarise58 = (items: ReadonlyArray<Item58>): Summary58 => ({
  items,
  source: null,
})

export const total58 = (items: ReadonlyArray<Item58>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line58 = (item: Item58): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count58 = (items: ReadonlyArray<Item58>): number => items.length + summarise57([]).items.length

export const orders58 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next58 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped58 = (shipment: Shipment, item: Item58): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted58 = (item: Item58): string => {
  const result = quote({ weightGrams: 14750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product58 = (product: Product): string => truncate(describeProduct(product), 68, undefined)

export const invoice58 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced58 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
