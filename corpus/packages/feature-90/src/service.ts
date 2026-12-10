import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise89 } from "@corpus/feature-89"
import type { Item90, Summary90 } from "#/model.ts"

export const summarise90 = (items: ReadonlyArray<Item90>): Summary90 => ({
  items,
  source: null,
})

export const total90 = (items: ReadonlyArray<Item90>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line90 = (item: Item90): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count90 = (items: ReadonlyArray<Item90>): number => items.length + summarise89([]).items.length

export const orders90 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next90 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped90 = (shipment: Shipment, item: Item90): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted90 = (item: Item90): string => {
  const result = quote({ weightGrams: 22750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product90 = (product: Product): string => truncate(describeProduct(product), 100, undefined)

export const invoice90 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced90 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
