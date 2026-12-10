import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise25 } from "@corpus/feature-25"
import type { Item26, Summary26 } from "#/model.ts"

export const summarise26 = (items: ReadonlyArray<Item26>): Summary26 => ({
  items,
  source: null,
})

export const total26 = (items: ReadonlyArray<Item26>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line26 = (item: Item26): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count26 = (items: ReadonlyArray<Item26>): number => items.length + summarise25([]).items.length

export const orders26 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next26 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped26 = (shipment: Shipment, item: Item26): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted26 = (item: Item26): string => {
  const result = quote({ weightGrams: 6750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product26 = (product: Product): string => truncate(describeProduct(product), 36, undefined)

export const invoice26 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced26 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
