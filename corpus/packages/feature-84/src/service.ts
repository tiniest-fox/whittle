import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise83 } from "@corpus/feature-83"
import type { Item84, Summary84 } from "#/model.ts"

export const summarise84 = (items: ReadonlyArray<Item84>): Summary84 => ({
  items,
  source: null,
})

export const total84 = (items: ReadonlyArray<Item84>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line84 = (item: Item84): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count84 = (items: ReadonlyArray<Item84>): number => items.length + summarise83([]).items.length

export const orders84 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next84 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped84 = (shipment: Shipment, item: Item84): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted84 = (item: Item84): string => {
  const result = quote({ weightGrams: 21250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product84 = (product: Product): string => truncate(describeProduct(product), 94, undefined)

export const invoice84 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced84 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
