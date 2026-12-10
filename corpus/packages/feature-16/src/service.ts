import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise15 } from "@corpus/feature-15"
import type { Item16, Summary16 } from "#/model.ts"

export const summarise16 = (items: ReadonlyArray<Item16>): Summary16 => ({
  items,
  source: null,
})

export const total16 = (items: ReadonlyArray<Item16>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line16 = (item: Item16): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count16 = (items: ReadonlyArray<Item16>): number => items.length + summarise15([]).items.length

export const orders16 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next16 = (order: Order): string => statusLabel(advance(order.status), true)

export const shipped16 = (shipment: Shipment, item: Item16): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted16 = (item: Item16): string => {
  const result = quote({ weightGrams: 4250 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product16 = (product: Product): string => truncate(describeProduct(product), 26, undefined)

export const invoice16 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced16 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
