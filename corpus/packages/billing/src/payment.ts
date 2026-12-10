import { err, type Money, ok, type Result } from "@corpus/core"

export type Payment =
  | { readonly method: "card"; readonly last4: string }
  | { readonly method: "transfer"; readonly iban: string }
  | { readonly method: "voucher"; readonly code: string; readonly balance: Money }

export const charge = (
  payment: Payment,
  amount: Money,
): Result<string, "Declined" | "InsufficientBalance" | "Expired"> => {
  if (payment.method === "voucher" && payment.balance.amount < amount.amount) {
    return err("InsufficientBalance")
  }
  return ok(`${payment.method}:${amount.amount}`)
}

export const paymentLabel = (payment: Payment): string =>
  payment.method === "card" ? `card ending ${payment.last4}` : payment.method

/** Its error channel allows `undefined`, which no refund gives: B survives, and `??` dies. */
export const refund = (payment: Payment): Result<string, "Closed" | undefined> =>
  payment.method === "voucher" ? err("Closed") : ok(payment.method)
