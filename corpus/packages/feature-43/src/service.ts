import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise42 } from "@corpus/feature-42"
import type { Item43, Summary43 } from "#/model.ts"

export const summarise43 = (items: ReadonlyArray<Item43>): Summary43 => ({
  items,
  source: null,
})

export const total43 = (items: ReadonlyArray<Item43>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line43 = (item: Item43): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count43 = (items: ReadonlyArray<Item43>): number => items.length + summarise42([]).items.length

export const orders43 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next43 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped43 = (shipment: Shipment, item: Item43): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted43 = (item: Item43): string => {
  const result = quote({ weightGrams: 11000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product43 = (product: Product): string => truncate(describeProduct(product), 53, undefined)

export const invoice43 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced43 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
