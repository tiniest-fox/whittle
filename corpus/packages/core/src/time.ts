export type Instant = { readonly epochMillis: number }

export type Window = {
  readonly from: Instant
  readonly to: Instant
  readonly label?: string | undefined
}

export const instant = (epochMillis: number): Instant => ({ epochMillis })

export const days = (count: number): number => count * 24 * 60 * 60 * 1000

export const within = (window: Window, at: Instant): boolean =>
  window.from.epochMillis <= at.epochMillis && at.epochMillis <= window.to.epochMillis

export const later = (at: Instant, millis: number): Instant => instant(at.epochMillis + millis)

export const describeWindow = (window: Window): string =>
  window.label ?? `${window.from.epochMillis}–${window.to.epochMillis}`
