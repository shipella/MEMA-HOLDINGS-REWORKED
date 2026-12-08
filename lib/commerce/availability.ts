export const availabilityOverrides = ["OUT_OF_STOCK", "UNAVAILABLE"] as const
export type AvailabilityOverride = typeof availabilityOverrides[number]
export type Availability = AvailabilityOverride | "AVAILABLE"

export function getAvailability(product: {
  availabilityOverride?: AvailabilityOverride | null
  kind?: string
  stock?: number | null
  inStock?: boolean
}): Availability {
  if (product.availabilityOverride) return product.availabilityOverride
  if (product.stock === 0) return "OUT_OF_STOCK"
  if (product.inStock === false) return product.kind === "PLAN" ? "UNAVAILABLE" : "OUT_OF_STOCK"
  return "AVAILABLE"
}

export function availabilityLabel(status: Availability, sw = false) {
  if (status === "OUT_OF_STOCK") return sw ? "Imeisha" : "Out of stock"
  if (status === "UNAVAILABLE") return sw ? "Haipatikani" : "Unavailable"
  return sw ? "Inapatikana" : "Available to order"
}
