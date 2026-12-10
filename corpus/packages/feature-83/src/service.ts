import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise82 } from "@corpus/feature-82"
import type { Item83, Summary83 } from "#/model.ts"

export const summarise83 = (items: ReadonlyArray<Item83>): Summary83 => ({
  items,
  source: null,
})

export const total83 = (items: ReadonlyArray<Item83>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line83 = (item: Item83): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count83 = (items: ReadonlyArray<Item83>): number => items.length + summarise82([]).items.length

export const orders83 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next83 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped83 = (shipment: Shipment, item: Item83): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted83 = (item: Item83): string => {
  const result = quote({ weightGrams: 21000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product83 = (product: Product): string => truncate(describeProduct(product), 93, undefined)

export const invoice83 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced83 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
