import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise70 } from "@corpus/feature-70"
import type { Item71, Summary71 } from "#/model.ts"

export const summarise71 = (items: ReadonlyArray<Item71>): Summary71 => ({
  items,
  source: null,
})

export const total71 = (items: ReadonlyArray<Item71>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line71 = (item: Item71): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count71 = (items: ReadonlyArray<Item71>): number => items.length + summarise70([]).items.length

export const orders71 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next71 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped71 = (shipment: Shipment, item: Item71): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted71 = (item: Item71): string => {
  const result = quote({ weightGrams: 18000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product71 = (product: Product): string => truncate(describeProduct(product), 81, undefined)

export const invoice71 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced71 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
