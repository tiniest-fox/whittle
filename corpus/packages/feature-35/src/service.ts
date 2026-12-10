import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise34 } from "@corpus/feature-34"
import type { Item35, Summary35 } from "#/model.ts"

export const summarise35 = (items: ReadonlyArray<Item35>): Summary35 => ({
  items,
  source: null,
})

export const total35 = (items: ReadonlyArray<Item35>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line35 = (item: Item35): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count35 = (items: ReadonlyArray<Item35>): number => items.length + summarise34([]).items.length

export const orders35 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next35 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped35 = (shipment: Shipment, item: Item35): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted35 = (item: Item35): string => {
  const result = quote({ weightGrams: 9000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product35 = (product: Product): string => truncate(describeProduct(product), 45, undefined)

export const invoice35 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced35 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
