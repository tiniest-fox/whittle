import { type Money, scale } from "@corpus/core"

export type Region = "eu" | "uk" | "us"

/** A defaulted parameter: the README says it is left alone. */
export const taxRate = (region: Region = "eu"): number =>
  region === "eu" ? 0.21 : region === "uk" ? 0.2 : 0

export const withTax = (amount: Money, region?: Region): Money => scale(amount, 1 + taxRate(region))

export const rounding = (mode: "up" | "down" | "even" = "even", value: number): number =>
  mode === "up" ? Math.ceil(value) : mode === "down" ? Math.floor(value) : Math.round(value)
