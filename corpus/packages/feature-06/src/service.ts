import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise5 } from "@corpus/feature-05"
import type { Item6, Summary6 } from "#/model.ts"

export const summarise6 = (items: ReadonlyArray<Item6>): Summary6 => ({
  items,
  source: null,
})

export const total6 = (items: ReadonlyArray<Item6>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line6 = (item: Item6): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count6 = (items: ReadonlyArray<Item6>): number => items.length + summarise5([]).items.length

export const orders6 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next6 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped6 = (shipment: Shipment, item: Item6): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted6 = (item: Item6): string => {
  const result = quote({ weightGrams: 1750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product6 = (product: Product): string => truncate(describeProduct(product), 16, undefined)

export const invoice6 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced6 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
