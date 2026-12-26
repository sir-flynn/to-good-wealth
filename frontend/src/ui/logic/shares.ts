const MAX_ORDER = 1_000_000

/** Most shares the cash will buy. */
export const maxShares = (cash: number, price: number) =>
  price > 0 ? Math.min(MAX_ORDER, Math.max(0, Math.floor(cash / price))) : 0

/** A comfortable stepper increment: 1, 2 or 5 times a power of ten, about a twentieth of the maximum. */
export function stepFor(max: number): number {
  const target = max / 20
  if (target <= 1) return 1
  const power = 10 ** Math.floor(Math.log10(target))
  const lead = target / power
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * power
}

/** Where a price sits in its usual range, 0 to 1. */
export function pricePosition(price: number, low: number, high: number): number {
  if (high <= low) return 0.5
  return Math.min(1, Math.max(0, (price - low) / (high - low)))
}
