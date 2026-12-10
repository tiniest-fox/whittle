import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import type { Item0, Summary0 } from "#/model.ts"

export const summarise0 = (items: ReadonlyArray<Item0>): Summary0 => ({
  items,
  source: null,
})

export const total0 = (items: ReadonlyArray<Item0>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line0 = (item: Item0): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count0 = (items: ReadonlyArray<Item0>): number => items.length

export const orders0 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next0 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped0 = (shipment: Shipment, item: Item0): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted0 = (item: Item0): string => {
  const result = quote({ weightGrams: 250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product0 = (product: Product): string => truncate(describeProduct(product), 10, undefined)

export const invoice0 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced0 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
