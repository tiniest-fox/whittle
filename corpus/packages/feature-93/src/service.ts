import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise92 } from "@corpus/feature-92"
import type { Item93, Summary93 } from "#/model.ts"

export const summarise93 = (items: ReadonlyArray<Item93>): Summary93 => ({
  items,
  source: null,
})

export const total93 = (items: ReadonlyArray<Item93>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line93 = (item: Item93): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count93 = (items: ReadonlyArray<Item93>): number => items.length + summarise92([]).items.length

export const orders93 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next93 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped93 = (shipment: Shipment, item: Item93): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted93 = (item: Item93): string => {
  const result = quote({ weightGrams: 23500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product93 = (product: Product): string => truncate(describeProduct(product), 103, undefined)

export const invoice93 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced93 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
