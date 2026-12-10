import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise40 } from "@corpus/feature-40"
import type { Item41, Summary41 } from "#/model.ts"

export const summarise41 = (items: ReadonlyArray<Item41>): Summary41 => ({
  items,
  source: null,
})

export const total41 = (items: ReadonlyArray<Item41>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line41 = (item: Item41): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count41 = (items: ReadonlyArray<Item41>): number => items.length + summarise40([]).items.length

export const orders41 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next41 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped41 = (shipment: Shipment, item: Item41): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted41 = (item: Item41): string => {
  const result = quote({ weightGrams: 10500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product41 = (product: Product): string => truncate(describeProduct(product), 51, undefined)

export const invoice41 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced41 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
