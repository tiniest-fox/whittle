import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise91 } from "@corpus/feature-91"
import type { Item92, Summary92 } from "#/model.ts"

export const summarise92 = (items: ReadonlyArray<Item92>): Summary92 => ({
  items,
  source: null,
})

export const total92 = (items: ReadonlyArray<Item92>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line92 = (item: Item92): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count92 = (items: ReadonlyArray<Item92>): number => items.length + summarise91([]).items.length

export const orders92 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next92 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped92 = (shipment: Shipment, item: Item92): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted92 = (item: Item92): string => {
  const result = quote({ weightGrams: 23250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product92 = (product: Product): string => truncate(describeProduct(product), 102, undefined)

export const invoice92 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced92 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
