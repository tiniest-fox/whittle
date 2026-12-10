import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise50 } from "@corpus/feature-50"
import type { Item51, Summary51 } from "#/model.ts"

export const summarise51 = (items: ReadonlyArray<Item51>): Summary51 => ({
  items,
  source: null,
})

export const total51 = (items: ReadonlyArray<Item51>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line51 = (item: Item51): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count51 = (items: ReadonlyArray<Item51>): number => items.length + summarise50([]).items.length

export const orders51 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next51 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped51 = (shipment: Shipment, item: Item51): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted51 = (item: Item51): string => {
  const result = quote({ weightGrams: 13000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product51 = (product: Product): string => truncate(describeProduct(product), 61, undefined)

export const invoice51 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced51 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
