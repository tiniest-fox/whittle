import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise18 } from "@corpus/feature-18"
import type { Item19, Summary19 } from "#/model.ts"

export const summarise19 = (items: ReadonlyArray<Item19>): Summary19 => ({
  items,
  source: null,
})

export const total19 = (items: ReadonlyArray<Item19>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line19 = (item: Item19): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count19 = (items: ReadonlyArray<Item19>): number => items.length + summarise18([]).items.length

export const orders19 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next19 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped19 = (shipment: Shipment, item: Item19): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted19 = (item: Item19): string => {
  const result = quote({ weightGrams: 5000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product19 = (product: Product): string => truncate(describeProduct(product), 29, undefined)

export const invoice19 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced19 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
