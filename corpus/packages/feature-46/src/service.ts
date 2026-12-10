import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise45 } from "@corpus/feature-45"
import type { Item46, Summary46 } from "#/model.ts"

export const summarise46 = (items: ReadonlyArray<Item46>): Summary46 => ({
  items,
  source: null,
})

export const total46 = (items: ReadonlyArray<Item46>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line46 = (item: Item46): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count46 = (items: ReadonlyArray<Item46>): number => items.length + summarise45([]).items.length

export const orders46 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next46 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped46 = (shipment: Shipment, item: Item46): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted46 = (item: Item46): string => {
  const result = quote({ weightGrams: 11750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product46 = (product: Product): string => truncate(describeProduct(product), 56, undefined)

export const invoice46 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced46 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
