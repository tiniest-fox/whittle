import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise31 } from "@corpus/feature-31"
import type { Item32, Summary32 } from "#/model.ts"

export const summarise32 = (items: ReadonlyArray<Item32>): Summary32 => ({
  items,
  source: null,
})

export const total32 = (items: ReadonlyArray<Item32>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line32 = (item: Item32): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count32 = (items: ReadonlyArray<Item32>): number => items.length + summarise31([]).items.length

export const orders32 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next32 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped32 = (shipment: Shipment, item: Item32): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted32 = (item: Item32): string => {
  const result = quote({ weightGrams: 8250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product32 = (product: Product): string => truncate(describeProduct(product), 42, undefined)

export const invoice32 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced32 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
