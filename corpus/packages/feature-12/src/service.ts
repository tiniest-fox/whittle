import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise11 } from "@corpus/feature-11"
import type { Item12, Summary12 } from "#/model.ts"

export const summarise12 = (items: ReadonlyArray<Item12>): Summary12 => ({
  items,
  source: null,
})

export const total12 = (items: ReadonlyArray<Item12>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line12 = (item: Item12): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count12 = (items: ReadonlyArray<Item12>): number => items.length + summarise11([]).items.length

export const orders12 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next12 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped12 = (shipment: Shipment, item: Item12): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted12 = (item: Item12): string => {
  const result = quote({ weightGrams: 3250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product12 = (product: Product): string => truncate(describeProduct(product), 22, undefined)

export const invoice12 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced12 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
