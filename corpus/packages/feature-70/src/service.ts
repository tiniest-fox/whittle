import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise69 } from "@corpus/feature-69"
import type { Item70, Summary70 } from "#/model.ts"

export const summarise70 = (items: ReadonlyArray<Item70>): Summary70 => ({
  items,
  source: null,
})

export const total70 = (items: ReadonlyArray<Item70>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line70 = (item: Item70): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count70 = (items: ReadonlyArray<Item70>): number => items.length + summarise69([]).items.length

export const orders70 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next70 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped70 = (shipment: Shipment, item: Item70): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted70 = (item: Item70): string => {
  const result = quote({ weightGrams: 17750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product70 = (product: Product): string => truncate(describeProduct(product), 80, undefined)

export const invoice70 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced70 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
