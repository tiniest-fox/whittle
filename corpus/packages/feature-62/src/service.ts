import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise61 } from "@corpus/feature-61"
import type { Item62, Summary62 } from "#/model.ts"

export const summarise62 = (items: ReadonlyArray<Item62>): Summary62 => ({
  items,
  source: null,
})

export const total62 = (items: ReadonlyArray<Item62>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line62 = (item: Item62): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count62 = (items: ReadonlyArray<Item62>): number => items.length + summarise61([]).items.length

export const orders62 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next62 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped62 = (shipment: Shipment, item: Item62): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted62 = (item: Item62): string => {
  const result = quote({ weightGrams: 15750 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product62 = (product: Product): string => truncate(describeProduct(product), 72, undefined)

export const invoice62 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced62 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
