/** Each step leaves about this share of the dots. Small enough that nobody sees one, unless they look for it. */
const STEP = 0.8
/** The least time between two steps, in milliseconds. */
const APART_MS = 2500

/** From every dot down to one for each point of the page, as shares of a side. `ratio` is how many dots there are along a point to begin with. */
export function sidesFor(ratio: number): number[] {
  const floor = Math.min(1, 1 / ratio)
  const steps = Math.ceil(Math.log(floor ** 2) / Math.log(STEP) - 1e-6)
  return Array.from({ length: Math.max(0, steps) + 1 }, (_, i) => floor ** (steps > 0 ? i / steps : 0))
}

/**
 * Lets go of dots, a few at a time, for as long as pictures come too slowly, and never takes them back: a picture that wavers is worse than one that is
 * a little softer. What was let go of is kept for as long as the page is open.
 */
export class FewerDots {
  private step = 0
  /** How many dots there should be along a point of the page. It outlasts any window, so that changing its size over and over costs no more dots. */
  private wanted = Infinity
  private changedAt = -Infinity

  constructor(private sides: readonly number[]) {}

  /** How long each side of the picture is, beside all of it. */
  get side() { return this.sides[this.step] }
  /** Whether there are any more to let go of. */
  get room() { return this.step < this.sides.length - 1 }

  /** Another window or screen has more dots to begin with, or fewer. The picture goes on at about the same fineness. */
  fit(sides: readonly number[]) {
    if (sides.length === this.sides.length && sides.every((side, i) => side === this.sides[i])) return
    this.sides = sides
    const off = (side: number) => Math.abs(Math.log(side / sides.at(-1)! / this.wanted))
    this.step = this.wanted === Infinity ? 0 : sides.reduce((best, side, i) => (off(side) < off(sides[best]) ? i : best), 0)
  }

  /** Hears whether the last pictures were too slow, and says whether the size has changed. */
  hear(slow: boolean, now: number): boolean {
    if (!slow || !this.room || now - this.changedAt < APART_MS) return false
    this.step++
    this.changedAt = now
    this.wanted = this.side / this.sides.at(-1)!
    return true
  }
}

const all = new Map<string, FewerDots>()
/** What was found out for the board or a place at one level, each by itself, since they ask for very different work. */
export function dotsOf(what: string, sides: readonly number[]): FewerDots {
  const found = all.get(what)
  if (!found) return all.set(what, new FewerDots(sides)).get(what)!
  found.fit(sides)
  return found
}
