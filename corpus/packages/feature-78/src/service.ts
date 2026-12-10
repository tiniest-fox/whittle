import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise77 } from "@corpus/feature-77"
import type { Item78, Summary78 } from "#/model.ts"

export const summarise78 = (items: ReadonlyArray<Item78>): Summary78 => ({
  items,
  source: null,
})

export const total78 = (items: ReadonlyArray<Item78>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line78 = (item: Item78): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count78 = (items: ReadonlyArray<Item78>): number => items.length + summarise77([]).items.length

export const orders78 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next78 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped78 = (shipment: Shipment, item: Item78): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted78 = (item: Item78): string => {
  const result = quote({ weightGrams: 19750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product78 = (product: Product): string => truncate(describeProduct(product), 88, undefined)

export const invoice78 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced78 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
