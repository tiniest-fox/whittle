import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise52 } from "@corpus/feature-52"
import type { Item53, Summary53 } from "#/model.ts"

export const summarise53 = (items: ReadonlyArray<Item53>): Summary53 => ({
  items,
  source: null,
})

export const total53 = (items: ReadonlyArray<Item53>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line53 = (item: Item53): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count53 = (items: ReadonlyArray<Item53>): number => items.length + summarise52([]).items.length

export const orders53 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next53 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped53 = (shipment: Shipment, item: Item53): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted53 = (item: Item53): string => {
  const result = quote({ weightGrams: 13500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product53 = (product: Product): string => truncate(describeProduct(product), 63, undefined)

export const invoice53 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced53 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
