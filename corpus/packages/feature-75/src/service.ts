import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise74 } from "@corpus/feature-74"
import type { Item75, Summary75 } from "#/model.ts"

export const summarise75 = (items: ReadonlyArray<Item75>): Summary75 => ({
  items,
  source: null,
})

export const total75 = (items: ReadonlyArray<Item75>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line75 = (item: Item75): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count75 = (items: ReadonlyArray<Item75>): number => items.length + summarise74([]).items.length

export const orders75 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next75 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped75 = (shipment: Shipment, item: Item75): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted75 = (item: Item75): string => {
  const result = quote({ weightGrams: 19000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product75 = (product: Product): string => truncate(describeProduct(product), 85, undefined)

export const invoice75 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced75 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
