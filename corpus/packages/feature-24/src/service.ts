import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise23 } from "@corpus/feature-23"
import type { Item24, Summary24 } from "#/model.ts"

export const summarise24 = (items: ReadonlyArray<Item24>): Summary24 => ({
  items,
  source: null,
})

export const total24 = (items: ReadonlyArray<Item24>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line24 = (item: Item24): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count24 = (items: ReadonlyArray<Item24>): number => items.length + summarise23([]).items.length

export const orders24 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next24 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped24 = (shipment: Shipment, item: Item24): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted24 = (item: Item24): string => {
  const result = quote({ weightGrams: 6250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product24 = (product: Product): string => truncate(describeProduct(product), 34, undefined)

export const invoice24 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced24 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
