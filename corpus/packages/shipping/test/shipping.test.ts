import { address, oneLine } from "#/address.ts"
import { quote } from "#/quote.ts"
import { firstEvent } from "#/track.ts"

export const line = oneLine({ ...address("1 Road", "Town", "NL"), line2: "Flat 2" })
export const quoted = quote({ weightGrams: 1, fragile: true }, address("a", "b", "c"), {
  type: "Pickup",
  store: "s",
})
export const first = firstEvent({ id: "s" as never, events: [], delivered: false })
