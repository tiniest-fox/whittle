import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise22 } from "@corpus/feature-22"
import type { Item23, Summary23 } from "#/model.ts"

export const summarise23 = (items: ReadonlyArray<Item23>): Summary23 => ({
  items,
  source: null,
})

export const total23 = (items: ReadonlyArray<Item23>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line23 = (item: Item23): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count23 = (items: ReadonlyArray<Item23>): number => items.length + summarise22([]).items.length

export const orders23 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next23 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped23 = (shipment: Shipment, item: Item23): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted23 = (item: Item23): string => {
  const result = quote({ weightGrams: 6000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product23 = (product: Product): string => truncate(describeProduct(product), 33, undefined)

export const invoice23 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced23 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
