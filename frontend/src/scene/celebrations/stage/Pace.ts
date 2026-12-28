/** Safe for anyone sensitive to flashing light: at most three fireworks open in any second, whatever they are for. */
const APART = 0.36
const PATIENCE = 1.2

/** Gives each firework its moment, across everything that is being celebrated at once. */
export class Pace {
  private booked: number[] = []

  /** The nearest moment from this one on with nothing else within `apart` seconds, or null when there is too much going on. */
  book(at: number, apart = APART): number | null {
    let when = at
    for (const other of this.booked) if (Math.abs(other - when) < apart) when = other + apart
    if (when - at > PATIENCE) return null
    this.booked = [...this.booked, when].sort((a, b) => a - b)
    return when
  }

  clear() { this.booked = [] }
}
