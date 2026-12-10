import { charge } from "#/payment.ts"
import { taxRate } from "#/tax.ts"

export const rate = taxRate("us")
export const charged = charge({ method: "transfer", iban: "x" }, { amount: 1, currency: "EUR" })
