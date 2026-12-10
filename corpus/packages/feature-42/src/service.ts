import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise41 } from "@corpus/feature-41"
import type { Item42, Summary42 } from "#/model.ts"

export const summarise42 = (items: ReadonlyArray<Item42>): Summary42 => ({
  items,
  source: null,
})

export const total42 = (items: ReadonlyArray<Item42>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line42 = (item: Item42): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count42 = (items: ReadonlyArray<Item42>): number => items.length + summarise41([]).items.length

export const orders42 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next42 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped42 = (shipment: Shipment, item: Item42): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted42 = (item: Item42): string => {
  const result = quote({ weightGrams: 10750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product42 = (product: Product): string => truncate(describeProduct(product), 52, undefined)

export const invoice42 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced42 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
