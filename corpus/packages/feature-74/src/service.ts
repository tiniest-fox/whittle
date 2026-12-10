import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise73 } from "@corpus/feature-73"
import type { Item74, Summary74 } from "#/model.ts"

export const summarise74 = (items: ReadonlyArray<Item74>): Summary74 => ({
  items,
  source: null,
})

export const total74 = (items: ReadonlyArray<Item74>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line74 = (item: Item74): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count74 = (items: ReadonlyArray<Item74>): number => items.length + summarise73([]).items.length

export const orders74 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next74 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped74 = (shipment: Shipment, item: Item74): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted74 = (item: Item74): string => {
  const result = quote({ weightGrams: 18750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product74 = (product: Product): string => truncate(describeProduct(product), 84, undefined)

export const invoice74 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced74 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
