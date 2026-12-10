import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise86 } from "@corpus/feature-86"
import type { Item87, Summary87 } from "#/model.ts"

export const summarise87 = (items: ReadonlyArray<Item87>): Summary87 => ({
  items,
  source: null,
})

export const total87 = (items: ReadonlyArray<Item87>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line87 = (item: Item87): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count87 = (items: ReadonlyArray<Item87>): number => items.length + summarise86([]).items.length

export const orders87 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next87 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped87 = (shipment: Shipment, item: Item87): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted87 = (item: Item87): string => {
  const result = quote({ weightGrams: 22000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product87 = (product: Product): string => truncate(describeProduct(product), 97, undefined)

export const invoice87 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced87 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
