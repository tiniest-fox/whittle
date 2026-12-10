export type Status = "draft" | "placed" | "paid" | "shipped" | "cancelled"

export const canCancel = (status: "draft" | "placed" | "paid" | "shipped"): boolean =>
  status === "draft" || status === "placed"

export const advance = (status: Status): Status => {
  switch (status) {
    case "draft":
      return "placed"
    case "placed":
      return "paid"
    case "paid":
      return "shipped"
    case "shipped":
    case "cancelled":
      return status
  }
}

export const statusLabel = (status: Status, verbose = false): string =>
  verbose ? `order is ${status}` : status

export const isFinal = (status: Status): boolean => status === "shipped" || status === "cancelled"
