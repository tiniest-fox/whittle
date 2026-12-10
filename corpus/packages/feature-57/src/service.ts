import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise56 } from "@corpus/feature-56"
import type { Item57, Summary57 } from "#/model.ts"

export const summarise57 = (items: ReadonlyArray<Item57>): Summary57 => ({
  items,
  source: null,
})

export const total57 = (items: ReadonlyArray<Item57>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line57 = (item: Item57): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count57 = (items: ReadonlyArray<Item57>): number => items.length + summarise56([]).items.length

export const orders57 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next57 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped57 = (shipment: Shipment, item: Item57): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted57 = (item: Item57): string => {
  const result = quote({ weightGrams: 14500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product57 = (product: Product): string => truncate(describeProduct(product), 67, undefined)

export const invoice57 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced57 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
