import { add, formatMoney, money, sum, zero } from "#/money.ts"
import { truncate } from "#/text.ts"

export const added = add(money(1, "EUR"), money(2, "EUR"))
export const shown = formatMoney(money(1, "EUR", 3), "de")
export const total = sum([money(1, "EUR"), zero("EUR")], "EUR")
export const cut = truncate("long text", 4, undefined)
