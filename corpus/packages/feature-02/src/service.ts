import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise1 } from "@corpus/feature-01"
import type { Item2, Summary2 } from "#/model.ts"

export const summarise2 = (items: ReadonlyArray<Item2>): Summary2 => ({
  items,
  source: null,
})

export const total2 = (items: ReadonlyArray<Item2>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line2 = (item: Item2): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count2 = (items: ReadonlyArray<Item2>): number => items.length + summarise1([]).items.length

export const orders2 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next2 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped2 = (shipment: Shipment, item: Item2): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted2 = (item: Item2): string => {
  const result = quote({ weightGrams: 750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product2 = (product: Product): string => truncate(describeProduct(product), 12, undefined)

export const invoice2 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced2 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
