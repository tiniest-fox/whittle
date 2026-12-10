import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise4 } from "@corpus/feature-04"
import type { Item5, Summary5 } from "#/model.ts"

export const summarise5 = (items: ReadonlyArray<Item5>): Summary5 => ({
  items,
  source: null,
})

export const total5 = (items: ReadonlyArray<Item5>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line5 = (item: Item5): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count5 = (items: ReadonlyArray<Item5>): number => items.length + summarise4([]).items.length

export const orders5 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next5 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped5 = (shipment: Shipment, item: Item5): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted5 = (item: Item5): string => {
  const result = quote({ weightGrams: 1500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product5 = (product: Product): string => truncate(describeProduct(product), 15, undefined)

export const invoice5 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced5 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
