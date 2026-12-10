import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise62 } from "@corpus/feature-62"
import type { Item63, Summary63 } from "#/model.ts"

export const summarise63 = (items: ReadonlyArray<Item63>): Summary63 => ({
  items,
  source: null,
})

export const total63 = (items: ReadonlyArray<Item63>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line63 = (item: Item63): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count63 = (items: ReadonlyArray<Item63>): number => items.length + summarise62([]).items.length

export const orders63 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next63 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped63 = (shipment: Shipment, item: Item63): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted63 = (item: Item63): string => {
  const result = quote({ weightGrams: 16000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product63 = (product: Product): string => truncate(describeProduct(product), 73, undefined)

export const invoice63 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced63 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
