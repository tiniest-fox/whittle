import type { Instant, ShipmentId } from "@corpus/core"

export type Event = { readonly at: Instant; readonly where: string }

/** A named nullable type: P4 sees through the name, and drops the null in it. */
export type MaybeEvent = Event | null

export type Shipment = {
  readonly id: ShipmentId
  readonly events: ReadonlyArray<Event>
  readonly delivered: boolean
}

export const lastEvent = (shipment: Shipment): MaybeEvent => shipment.events.at(-1) ?? null

export const firstEvent = (shipment: Shipment): Event | undefined => shipment.events[0]

export const whereNow = (shipment: Shipment): string => lastEvent(shipment)?.where ?? "unknown"

export const deliveredAt = (shipment: Shipment): Instant | null =>
  shipment.delivered ? (shipment.events.at(-1)?.at ?? null) : null
