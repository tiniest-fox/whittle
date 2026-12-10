import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise29 } from "@corpus/feature-29"
import type { Item30, Summary30 } from "#/model.ts"

export const summarise30 = (items: ReadonlyArray<Item30>): Summary30 => ({
  items,
  source: null,
})

export const total30 = (items: ReadonlyArray<Item30>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line30 = (item: Item30): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count30 = (items: ReadonlyArray<Item30>): number => items.length + summarise29([]).items.length

export const orders30 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next30 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped30 = (shipment: Shipment, item: Item30): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted30 = (item: Item30): string => {
  const result = quote({ weightGrams: 7750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product30 = (product: Product): string => truncate(describeProduct(product), 40, undefined)

export const invoice30 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced30 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
