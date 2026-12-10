import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise46 } from "@corpus/feature-46"
import type { Item47, Summary47 } from "#/model.ts"

export const summarise47 = (items: ReadonlyArray<Item47>): Summary47 => ({
  items,
  source: null,
})

export const total47 = (items: ReadonlyArray<Item47>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line47 = (item: Item47): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "us"))}`

export const count47 = (items: ReadonlyArray<Item47>): number => items.length + summarise46([]).items.length

export const orders47 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next47 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped47 = (shipment: Shipment, item: Item47): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted47 = (item: Item47): string => {
  const result = quote({ weightGrams: 12000 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product47 = (product: Product): string => truncate(describeProduct(product), 57, undefined)

export const invoice47 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced47 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
