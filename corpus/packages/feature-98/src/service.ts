import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise97 } from "@corpus/feature-97"
import type { Item98, Summary98 } from "#/model.ts"

export const summarise98 = (items: ReadonlyArray<Item98>): Summary98 => ({
  items,
  source: null,
})

export const total98 = (items: ReadonlyArray<Item98>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line98 = (item: Item98): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count98 = (items: ReadonlyArray<Item98>): number => items.length + summarise97([]).items.length

export const orders98 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next98 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped98 = (shipment: Shipment, item: Item98): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted98 = (item: Item98): string => {
  const result = quote({ weightGrams: 24750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product98 = (product: Product): string => truncate(describeProduct(product), 108, undefined)

export const invoice98 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced98 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
