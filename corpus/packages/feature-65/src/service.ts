import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise64 } from "@corpus/feature-64"
import type { Item65, Summary65 } from "#/model.ts"

export const summarise65 = (items: ReadonlyArray<Item65>): Summary65 => ({
  items,
  source: null,
})

export const total65 = (items: ReadonlyArray<Item65>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line65 = (item: Item65): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count65 = (items: ReadonlyArray<Item65>): number => items.length + summarise64([]).items.length

export const orders65 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next65 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped65 = (shipment: Shipment, item: Item65): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted65 = (item: Item65): string => {
  const result = quote({ weightGrams: 16500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product65 = (product: Product): string => truncate(describeProduct(product), 75, undefined)

export const invoice65 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced65 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
