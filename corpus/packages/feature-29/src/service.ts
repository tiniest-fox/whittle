import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise28 } from "@corpus/feature-28"
import type { Item29, Summary29 } from "#/model.ts"

export const summarise29 = (items: ReadonlyArray<Item29>): Summary29 => ({
  items,
  source: null,
})

export const total29 = (items: ReadonlyArray<Item29>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line29 = (item: Item29): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count29 = (items: ReadonlyArray<Item29>): number => items.length + summarise28([]).items.length

export const orders29 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next29 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped29 = (shipment: Shipment, item: Item29): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted29 = (item: Item29): string => {
  const result = quote({ weightGrams: 7500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product29 = (product: Product): string => truncate(describeProduct(product), 39, undefined)

export const invoice29 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced29 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
