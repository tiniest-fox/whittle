import { formatMoney, joinWords, type Money, plural } from "@corpus/core"
import { type Invoice, invoiceLine } from "@corpus/billing"
import { type PricedPage, pageSize, statusLabel } from "@corpus/orders"
import { oneLine, type Address, type MaybeEvent } from "@corpus/shipping"

export const renderTotal = (total: Money, label?: string): string =>
  `${label ?? "Total"}: ${formatMoney(total)}`

export const renderPage = (page: PricedPage): string =>
  `${pageSize(page)} ${plural(pageSize(page), "order")}: ${joinWords(
    page.items.map((item) => statusLabel(item.status)),
  )}`

export const renderInvoice = (invoice: Invoice): string => invoiceLine(invoice)

export const renderEvent = (event: MaybeEvent): string =>
  event === null ? "no news" : `${event.where} at ${event.at.epochMillis}`

/** Takes an address by its shape alone: nothing ties this to `Address` but structure. */
export const renderLabel = (where: { readonly line1: string; readonly city: string }): string =>
  `${where.line1}\n${where.city}`

export const renderAddress = (address: Address): string => oneLine(address)
