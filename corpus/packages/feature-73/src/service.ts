import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise72 } from "@corpus/feature-72"
import type { Item73, Summary73 } from "#/model.ts"

export const summarise73 = (items: ReadonlyArray<Item73>): Summary73 => ({
  items,
  source: null,
})

export const total73 = (items: ReadonlyArray<Item73>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line73 = (item: Item73): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count73 = (items: ReadonlyArray<Item73>): number => items.length + summarise72([]).items.length

export const orders73 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next73 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped73 = (shipment: Shipment, item: Item73): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted73 = (item: Item73): string => {
  const result = quote({ weightGrams: 18500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product73 = (product: Product): string => truncate(describeProduct(product), 83, undefined)

export const invoice73 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced73 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
