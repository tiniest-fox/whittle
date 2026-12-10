import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise8 } from "@corpus/feature-08"
import type { Item9, Summary9 } from "#/model.ts"

export const summarise9 = (items: ReadonlyArray<Item9>): Summary9 => ({
  items,
  source: null,
})

export const total9 = (items: ReadonlyArray<Item9>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line9 = (item: Item9): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count9 = (items: ReadonlyArray<Item9>): number => items.length + summarise8([]).items.length

export const orders9 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next9 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped9 = (shipment: Shipment, item: Item9): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted9 = (item: Item9): string => {
  const result = quote({ weightGrams: 2500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product9 = (product: Product): string => truncate(describeProduct(product), 19, undefined)

export const invoice9 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced9 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
