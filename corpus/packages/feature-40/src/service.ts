import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise39 } from "@corpus/feature-39"
import type { Item40, Summary40 } from "#/model.ts"

export const summarise40 = (items: ReadonlyArray<Item40>): Summary40 => ({
  items,
  source: null,
})

export const total40 = (items: ReadonlyArray<Item40>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line40 = (item: Item40): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count40 = (items: ReadonlyArray<Item40>): number => items.length + summarise39([]).items.length

export const orders40 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next40 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped40 = (shipment: Shipment, item: Item40): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted40 = (item: Item40): string => {
  const result = quote({ weightGrams: 10250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product40 = (product: Product): string => truncate(describeProduct(product), 50, undefined)

export const invoice40 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced40 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
