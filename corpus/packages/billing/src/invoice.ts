import { formatMoney, type InvoiceId, type Money } from "@corpus/core"
import type { Priced } from "@corpus/orders"
import { withTax } from "#/tax.ts"
import type { Payment } from "#/payment.ts"

export interface Invoice {
  readonly id: InvoiceId
  readonly order: Priced
  readonly gross: Money
  readonly payment?: Payment
  readonly notes: string | null
}

export const invoice = (id: InvoiceId, order: Priced, payment?: Payment): Invoice => ({
  id,
  order,
  gross: withTax(order.total),
  ...(payment === undefined ? {} : { payment }),
  notes: null,
})

export const invoiceLine = (value: Invoice): string =>
  `${value.id} ${formatMoney(value.gross)}${value.notes === null ? "" : ` (${value.notes})`}`

export const isPaid = (value: Invoice): boolean => value.payment !== undefined
