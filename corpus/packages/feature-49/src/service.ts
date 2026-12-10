import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise48 } from "@corpus/feature-48"
import type { Item49, Summary49 } from "#/model.ts"

export const summarise49 = (items: ReadonlyArray<Item49>): Summary49 => ({
  items,
  source: null,
})

export const total49 = (items: ReadonlyArray<Item49>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line49 = (item: Item49): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count49 = (items: ReadonlyArray<Item49>): number => items.length + summarise48([]).items.length

export const orders49 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next49 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped49 = (shipment: Shipment, item: Item49): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted49 = (item: Item49): string => {
  const result = quote({ weightGrams: 12500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product49 = (product: Product): string => truncate(describeProduct(product), 59, undefined)

export const invoice49 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced49 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
