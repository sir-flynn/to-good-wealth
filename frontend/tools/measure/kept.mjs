/**
 * Compares what the graphics card holds after each trip with what it held the last time somebody came home from the same place. Each place
 * leaves something of its own until the next has come, so trips to different places cannot be compared. Nor can the first round: by its end
 * everything has been drawn once, in each direction and after each neighbour.
 */
export function watchKept(places) {
  const held = new Map()
  let trip = 0
  return {
    /** What a trip left that the same trip did not leave before, in words, or nothing. */
    after(kept) {
      const place = places[trip % places.length]
      const first = Math.floor(trip++ / places.length) === 0
      if (first) return ''
      const before = held.get(place)
      if (!before) {
        held.set(place, { ...kept })
        return ''
      }
      const grown = Object.keys(kept).filter((what) => kept[what] !== before[what])
      return grown.map((what) => `${kept[what]} ${what} after ${place}, and not ${before[what]}`).join(', ')
    },
    /** The fewest trips with which anything is compared. */
    least: 2 * places.length + 1,
  }
}
