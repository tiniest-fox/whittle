import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise81 } from "@corpus/feature-81"
import type { Item82, Summary82 } from "#/model.ts"

export const summarise82 = (items: ReadonlyArray<Item82>): Summary82 => ({
  items,
  source: null,
})

export const total82 = (items: ReadonlyArray<Item82>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line82 = (item: Item82): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count82 = (items: ReadonlyArray<Item82>): number => items.length + summarise81([]).items.length

export const orders82 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next82 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped82 = (shipment: Shipment, item: Item82): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted82 = (item: Item82): string => {
  const result = quote({ weightGrams: 20750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product82 = (product: Product): string => truncate(describeProduct(product), 92, undefined)

export const invoice82 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced82 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
