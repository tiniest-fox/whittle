import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise35 } from "@corpus/feature-35"
import type { Item36, Summary36 } from "#/model.ts"

export const summarise36 = (items: ReadonlyArray<Item36>): Summary36 => ({
  items,
  source: null,
})

export const total36 = (items: ReadonlyArray<Item36>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line36 = (item: Item36): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count36 = (items: ReadonlyArray<Item36>): number => items.length + summarise35([]).items.length

export const orders36 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next36 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped36 = (shipment: Shipment, item: Item36): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted36 = (item: Item36): string => {
  const result = quote({ weightGrams: 9250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product36 = (product: Product): string => truncate(describeProduct(product), 46, undefined)

export const invoice36 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced36 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
