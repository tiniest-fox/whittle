import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise63 } from "@corpus/feature-63"
import type { Item64, Summary64 } from "#/model.ts"

export const summarise64 = (items: ReadonlyArray<Item64>): Summary64 => ({
  items,
  source: null,
})

export const total64 = (items: ReadonlyArray<Item64>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line64 = (item: Item64): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count64 = (items: ReadonlyArray<Item64>): number => items.length + summarise63([]).items.length

export const orders64 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next64 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped64 = (shipment: Shipment, item: Item64): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted64 = (item: Item64): string => {
  const result = quote({ weightGrams: 16250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product64 = (product: Product): string => truncate(describeProduct(product), 74, undefined)

export const invoice64 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced64 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
