import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise65 } from "@corpus/feature-65"
import type { Item66, Summary66 } from "#/model.ts"

export const summarise66 = (items: ReadonlyArray<Item66>): Summary66 => ({
  items,
  source: null,
})

export const total66 = (items: ReadonlyArray<Item66>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line66 = (item: Item66): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count66 = (items: ReadonlyArray<Item66>): number => items.length + summarise65([]).items.length

export const orders66 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next66 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped66 = (shipment: Shipment, item: Item66): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted66 = (item: Item66): string => {
  const result = quote({ weightGrams: 16750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product66 = (product: Product): string => truncate(describeProduct(product), 76, undefined)

export const invoice66 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced66 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
