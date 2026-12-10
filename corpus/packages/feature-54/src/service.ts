import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise53 } from "@corpus/feature-53"
import type { Item54, Summary54 } from "#/model.ts"

export const summarise54 = (items: ReadonlyArray<Item54>): Summary54 => ({
  items,
  source: null,
})

export const total54 = (items: ReadonlyArray<Item54>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line54 = (item: Item54): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count54 = (items: ReadonlyArray<Item54>): number => items.length + summarise53([]).items.length

export const orders54 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next54 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped54 = (shipment: Shipment, item: Item54): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted54 = (item: Item54): string => {
  const result = quote({ weightGrams: 13750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product54 = (product: Product): string => truncate(describeProduct(product), 64, undefined)

export const invoice54 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced54 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
