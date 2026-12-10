import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise75 } from "@corpus/feature-75"
import type { Item76, Summary76 } from "#/model.ts"

export const summarise76 = (items: ReadonlyArray<Item76>): Summary76 => ({
  items,
  source: null,
})

export const total76 = (items: ReadonlyArray<Item76>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line76 = (item: Item76): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count76 = (items: ReadonlyArray<Item76>): number => items.length + summarise75([]).items.length

export const orders76 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next76 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped76 = (shipment: Shipment, item: Item76): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted76 = (item: Item76): string => {
  const result = quote({ weightGrams: 19250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product76 = (product: Product): string => truncate(describeProduct(product), 86, undefined)

export const invoice76 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced76 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
