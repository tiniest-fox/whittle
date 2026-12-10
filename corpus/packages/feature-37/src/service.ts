import { formatMoney, money, sum, truncate, type Money } from "@corpus/core"
import { describeProduct, type Product } from "@corpus/catalog"
import { advance, type Order, page, pageSize, priced, statusLabel } from "@corpus/orders"
import { describeCarrier, oneLine, quote, whereNow, type Shipment } from "@corpus/shipping"
import { invoiceLine, type Invoice, withTax } from "@corpus/billing"
import { renderAddress, renderPage } from "@corpus/api"
import { summarise36 } from "@corpus/feature-36"
import type { Item37, Summary37 } from "#/model.ts"

export const summarise37 = (items: ReadonlyArray<Item37>): Summary37 => ({
  items,
  source: null,
})

export const total37 = (items: ReadonlyArray<Item37>): Money =>
  sum(
    items.map((item) => item.total),
    "EUR",
  )

export const line37 = (item: Item37): string =>
  `${oneLine(item.to)} via ${describeCarrier(item.carrier)} ${formatMoney(withTax(item.total, "uk"))}`

export const count37 = (items: ReadonlyArray<Item37>): number => items.length + summarise36([]).items.length

export const orders37 = (orders: ReadonlyArray<Order>): string =>
  renderPage(page(orders, "EUR")) + String(pageSize(page(orders, "EUR")))

export const next37 = (order: Order): string => statusLabel(advance(order.status), false)

export const shipped37 = (shipment: Shipment, item: Item37): string =>
  `${whereNow(shipment)} ${renderAddress(item.to)}`

export const quoted37 = (item: Item37): string => {
  const result = quote({ weightGrams: 9500 }, item.to, item.carrier)
  return result.ok ? formatMoney(result.value) : result.error
}

export const product37 = (product: Product): string => truncate(describeProduct(product), 47, undefined)

export const invoice37 = (invoice: Invoice): string => invoiceLine(invoice)

export const priced37 = (order: Order): Money => priced(order, "EUR").total ?? money(0, "EUR")
