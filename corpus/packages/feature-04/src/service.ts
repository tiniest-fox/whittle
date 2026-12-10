import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise3 } from "@corpus/feature-03"
import type { Item4, Summary4 } from "#/model.ts"

export const summarise4 = (items: ReadonlyArray<Item4>): Summary4 => ({
  items,
  source: null,
})

export const total4 = (items: ReadonlyArray<Item4>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line4 = (item: Item4): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count4 = (items: ReadonlyArray<Item4>): number => items.length + summarise3([]).items.length

export const orders4 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next4 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped4 = (shipment: Shipment, item: Item4): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted4 = (item: Item4): string => {
  const result = quote({ weightGrams: 1250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product4 = (product: Product): string => truncate(describeProduct(product), 14, undefined)

export const invoice4 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced4 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
