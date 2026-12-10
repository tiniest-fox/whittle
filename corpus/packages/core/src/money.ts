import { err, ok, type Result } from "#/result.ts"

export type Currency = "EUR" | "GBP" | "USD"

export interface Money {
  readonly amount: number
  readonly currency: Currency
  /** How many decimal places the amount is shown with; two when left out. */
  readonly precision?: number
}

export const money = (amount: number, currency: Currency, precision?: number): Money =>
  precision === undefined ? { amount, currency } : { amount, currency, precision }

export const add = (left: Money, right: Money): Result<Money, "CurrencyMismatch"> =>
  left.currency === right.currency
    ? ok({ ...left, amount: left.amount + right.amount })
    : err("CurrencyMismatch")

export const scale = (value: Money, factor: number): Money => ({
  ...value,
  amount: value.amount * factor,
})

export const zero = (currency: Currency): Money => ({ amount: 0, currency })

export const formatMoney = (value: Money, locale?: string): string => {
  const digits = value.precision ?? 2
  const prefix = locale === undefined ? "" : `${locale} `
  return `${prefix}${value.currency} ${value.amount.toFixed(digits)}`
}

export const sum = (values: ReadonlyArray<Money>, currency: Currency): Money =>
  values.reduce((total, value) => {
    const next = add(total, value)
    return next.ok ? next.value : total
  }, zero(currency))
