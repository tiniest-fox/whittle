import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise10 } from "@corpus/feature-10"
import type { Item11, Summary11 } from "#/model.ts"

export const summarise11 = (items: ReadonlyArray<Item11>): Summary11 => ({
  items,
  source: null,
})

export const total11 = (items: ReadonlyArray<Item11>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line11 = (item: Item11): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count11 = (items: ReadonlyArray<Item11>): number => items.length + summarise10([]).items.length

export const orders11 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next11 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped11 = (shipment: Shipment, item: Item11): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted11 = (item: Item11): string => {
  const result = quote({ weightGrams: 3000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product11 = (product: Product): string => truncate(describeProduct(product), 21, undefined)

export const invoice11 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced11 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
