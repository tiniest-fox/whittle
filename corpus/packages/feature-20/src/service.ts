import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise19 } from "@corpus/feature-19"
import type { Item20, Summary20 } from "#/model.ts"

export const summarise20 = (items: ReadonlyArray<Item20>): Summary20 => ({
  items,
  source: null,
})

export const total20 = (items: ReadonlyArray<Item20>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line20 = (item: Item20): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count20 = (items: ReadonlyArray<Item20>): number => items.length + summarise19([]).items.length

export const orders20 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next20 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped20 = (shipment: Shipment, item: Item20): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted20 = (item: Item20): string => {
  const result = quote({ weightGrams: 5250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product20 = (product: Product): string => truncate(describeProduct(product), 30, undefined)

export const invoice20 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced20 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
