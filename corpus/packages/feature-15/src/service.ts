import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise14 } from "@corpus/feature-14"
import type { Item15, Summary15 } from "#/model.ts"

export const summarise15 = (items: ReadonlyArray<Item15>): Summary15 => ({
  items,
  source: null,
})

export const total15 = (items: ReadonlyArray<Item15>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line15 = (item: Item15): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count15 = (items: ReadonlyArray<Item15>): number => items.length + summarise14([]).items.length

export const orders15 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next15 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped15 = (shipment: Shipment, item: Item15): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted15 = (item: Item15): string => {
  const result = quote({ weightGrams: 4000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product15 = (product: Product): string => truncate(describeProduct(product), 25, undefined)

export const invoice15 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced15 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
