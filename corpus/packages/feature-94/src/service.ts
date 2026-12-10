import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise93 } from "@corpus/feature-93"
import type { Item94, Summary94 } from "#/model.ts"

export const summarise94 = (items: ReadonlyArray<Item94>): Summary94 => ({
  items,
  source: null,
})

export const total94 = (items: ReadonlyArray<Item94>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line94 = (item: Item94): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count94 = (items: ReadonlyArray<Item94>): number => items.length + summarise93([]).items.length

export const orders94 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next94 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped94 = (shipment: Shipment, item: Item94): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted94 = (item: Item94): string => {
  const result = quote({ weightGrams: 23750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product94 = (product: Product): string => truncate(describeProduct(product), 104, undefined)

export const invoice94 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced94 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
