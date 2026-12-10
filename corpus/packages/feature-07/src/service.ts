import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise6 } from "@corpus/feature-06"
import type { Item7, Summary7 } from "#/model.ts"

export const summarise7 = (items: ReadonlyArray<Item7>): Summary7 => ({
  items,
  source: null,
})

export const total7 = (items: ReadonlyArray<Item7>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line7 = (item: Item7): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count7 = (items: ReadonlyArray<Item7>): number => items.length + summarise6([]).items.length

export const orders7 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next7 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped7 = (shipment: Shipment, item: Item7): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted7 = (item: Item7): string => {
  const result = quote({ weightGrams: 2000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product7 = (product: Product): string => truncate(describeProduct(product), 17, undefined)

export const invoice7 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced7 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
