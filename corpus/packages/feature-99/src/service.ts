import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise98 } from "@corpus/feature-98"
import type { Item99, Summary99 } from "#/model.ts"

export const summarise99 = (items: ReadonlyArray<Item99>): Summary99 => ({
  items,
  source: null,
})

export const total99 = (items: ReadonlyArray<Item99>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line99 = (item: Item99): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count99 = (items: ReadonlyArray<Item99>): number => items.length + summarise98([]).items.length

export const orders99 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next99 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped99 = (shipment: Shipment, item: Item99): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted99 = (item: Item99): string => {
  const result = quote({ weightGrams: 25000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product99 = (product: Product): string => truncate(describeProduct(product), 109, undefined)

export const invoice99 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced99 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
