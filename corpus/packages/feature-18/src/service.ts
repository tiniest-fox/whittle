import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise17 } from "@corpus/feature-17"
import type { Item18, Summary18 } from "#/model.ts"

export const summarise18 = (items: ReadonlyArray<Item18>): Summary18 => ({
  items,
  source: null,
})

export const total18 = (items: ReadonlyArray<Item18>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line18 = (item: Item18): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count18 = (items: ReadonlyArray<Item18>): number => items.length + summarise17([]).items.length

export const orders18 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next18 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped18 = (shipment: Shipment, item: Item18): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted18 = (item: Item18): string => {
  const result = quote({ weightGrams: 4750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product18 = (product: Product): string => truncate(describeProduct(product), 28, undefined)

export const invoice18 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced18 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
