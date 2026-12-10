import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise13 } from "@corpus/feature-13"
import type { Item14, Summary14 } from "#/model.ts"

export const summarise14 = (items: ReadonlyArray<Item14>): Summary14 => ({
  items,
  source: null,
})

export const total14 = (items: ReadonlyArray<Item14>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line14 = (item: Item14): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count14 = (items: ReadonlyArray<Item14>): number => items.length + summarise13([]).items.length

export const orders14 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next14 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped14 = (shipment: Shipment, item: Item14): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted14 = (item: Item14): string => {
  const result = quote({ weightGrams: 3750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product14 = (product: Product): string => truncate(describeProduct(product), 24, undefined)

export const invoice14 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced14 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
