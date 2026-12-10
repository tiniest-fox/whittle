import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise47 } from "@corpus/feature-47"
import type { Item48, Summary48 } from "#/model.ts"

export const summarise48 = (items: ReadonlyArray<Item48>): Summary48 => ({
  items,
  source: null,
})

export const total48 = (items: ReadonlyArray<Item48>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line48 = (item: Item48): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "eu"))}`

export const count48 = (items: ReadonlyArray<Item48>): number => items.length + summarise47([]).items.length

export const orders48 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next48 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped48 = (shipment: Shipment, item: Item48): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted48 = (item: Item48): string => {
  const result = quote({ weightGrams: 12250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product48 = (product: Product): string => truncate(describeProduct(product), 58, undefined)

export const invoice48 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced48 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
