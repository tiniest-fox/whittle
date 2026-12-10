import { type Money, type ProductId, scale } from "@corpus/core"

export type Line = {
  readonly product: ProductId
  readonly quantity: number
  readonly unitPrice: Money
  readonly note?: string
  readonly giftWrap: boolean | undefined
}

export const lineTotal = (line: Line): Money => scale(line.unitPrice, line.quantity)

export const makeLine = (product: ProductId, quantity: number, unitPrice: Money): Line => ({
  product,
  quantity,
  unitPrice,
  giftWrap: undefined,
})

export const withNote = (line: Line, note?: string): Line =>
  note === undefined ? line : { ...line, note }
