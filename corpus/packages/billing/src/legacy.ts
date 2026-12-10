/**
 * An error the unmutated program already has: whittle takes it as this file's baseline and
 * counts only errors a mutation adds.
 */
import type { Invoice } from "#/invoice.ts"

export const legacyTotal = (value: Invoice): number => value.gross.amount + value.order.discount

export const legacyNotes = (value: Invoice): string => value.notes ?? ""
