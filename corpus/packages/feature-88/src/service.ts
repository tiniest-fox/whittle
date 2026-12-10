import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise87 } from "@corpus/feature-87"
import type { Item88, Summary88 } from "#/model.ts"

export const summarise88 = (items: ReadonlyArray<Item88>): Summary88 => ({
  items,
  source: null,
})

export const total88 = (items: ReadonlyArray<Item88>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line88 = (item: Item88): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count88 = (items: ReadonlyArray<Item88>): number => items.length + summarise87([]).items.length

export const orders88 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next88 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped88 = (shipment: Shipment, item: Item88): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted88 = (item: Item88): string => {
  const result = quote({ weightGrams: 22250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product88 = (product: Product): string => truncate(describeProduct(product), 98, undefined)

export const invoice88 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced88 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
