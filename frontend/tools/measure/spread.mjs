// What a few measurements of the same thing say. The laptop is never quite still, so a single number would say too much.
const at = (sorted, share) => {
  const place = (sorted.length - 1) * share
  const below = Math.floor(place)
  return sorted[below] + (sorted[Math.min(below + 1, sorted.length - 1)] - sorted[below]) * (place - below)
}

/** `spread` is how far apart the middle half of the measurements lie. */
export function summary(values) {
  if (!values.length) throw new Error('Nothing was measured')
  const sorted = [...values].sort((a, b) => a - b)
  return { least: sorted[0], middle: at(sorted, 0.5), most: sorted.at(-1), spread: at(sorted, 0.75) - at(sorted, 0.25) }
}

/** Whether the new times are later than the old ones by more than twice what the old ones differ among themselves. */
export const isSlower = (before, now) => summary(now).middle > summary(before).middle + 2 * summary(before).spread
