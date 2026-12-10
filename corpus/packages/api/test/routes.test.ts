import { renderTotal } from "#/render.ts"
import { handle } from "#/routes.ts"

export const searched = handle({ path: "/search", text: "pen" }, new Map(), new Map())
export const tracked = handle(
  { path: "/track", body: { shipment: "s", verbose: undefined } },
  new Map(),
  new Map(),
)
export const total = renderTotal({ amount: 1, currency: "EUR" })
