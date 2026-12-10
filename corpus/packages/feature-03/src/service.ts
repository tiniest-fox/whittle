import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise2 } from "@corpus/feature-02"
import type { Item3, Summary3 } from "#/model.ts"

export const summarise3 = (items: ReadonlyArray<Item3>): Summary3 => ({
  items,
  source: null,
})

export const total3 = (items: ReadonlyArray<Item3>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line3 = (item: Item3): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count3 = (items: ReadonlyArray<Item3>): number => items.length + summarise2([]).items.length

export const orders3 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next3 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped3 = (shipment: Shipment, item: Item3): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted3 = (item: Item3): string => {
  const result = quote({ weightGrams: 1000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product3 = (product: Product): string => truncate(describeProduct(product), 13, undefined)

export const invoice3 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced3 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
