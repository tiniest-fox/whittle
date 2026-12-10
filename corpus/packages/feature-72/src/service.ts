import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise71 } from "@corpus/feature-71"
import type { Item72, Summary72 } from "#/model.ts"

export const summarise72 = (items: ReadonlyArray<Item72>): Summary72 => ({
  items,
  source: null,
})

export const total72 = (items: ReadonlyArray<Item72>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line72 = (item: Item72): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count72 = (items: ReadonlyArray<Item72>): number => items.length + summarise71([]).items.length

export const orders72 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next72 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped72 = (shipment: Shipment, item: Item72): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted72 = (item: Item72): string => {
  const result = quote({ weightGrams: 18250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product72 = (product: Product): string => truncate(describeProduct(product), 82, undefined)

export const invoice72 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced72 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
