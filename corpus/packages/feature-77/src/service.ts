import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise76 } from "@corpus/feature-76"
import type { Item77, Summary77 } from "#/model.ts"

export const summarise77 = (items: ReadonlyArray<Item77>): Summary77 => ({
  items,
  source: null,
})

export const total77 = (items: ReadonlyArray<Item77>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line77 = (item: Item77): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count77 = (items: ReadonlyArray<Item77>): number => items.length + summarise76([]).items.length

export const orders77 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next77 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped77 = (shipment: Shipment, item: Item77): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted77 = (item: Item77): string => {
  const result = quote({ weightGrams: 19500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product77 = (product: Product): string => truncate(describeProduct(product), 87, undefined)

export const invoice77 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced77 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
