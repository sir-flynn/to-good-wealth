const SAMPLE = 48
const USUAL_MS = 1000 / 60
const PAUSE_MS = 100
const TIE = 0.05 // so that a rate halfway between two choices, such as 90 Hz, does not waver between them

/** Draws on every nth refresh of the screen, never by a timer, so that each picture is shown for equally long. */
export class Beat {
  private readonly intervals: number[] = []
  /** The same ones, shortest first. Kept in order rather than sorted afresh, since this runs on every refresh. */
  private readonly sorted: number[] = []
  private tickedAt = 0
  private drawnAt = -Infinity

  /**
   * Milliseconds between refreshes. A machine that falls behind misses some, so this goes by the shorter intervals. A few
   * are averaged, since some browsers round their clock to a whole millisecond.
   */
  private get refresh(): number {
    const { sorted } = this
    if (!sorted.length) return USUAL_MS
    const short = sorted.slice(Math.floor(sorted.length * 0.1), Math.ceil(sorted.length * 0.4))
    return short.reduce((sum, ms) => sum + ms, 0) / short.length
  }

  /** Call on every refresh. Returns how many milliseconds apart pictures should now be, if this is a refresh to draw on. */
  tick(now: number, perSecond: number): number | null {
    const interval = now - this.tickedAt
    this.tickedAt = now
    if (interval > 0 && interval < PAUSE_MS) this.note(interval)
    const { refresh } = this
    const every = Math.max(1, Math.round(1000 / refresh / perSecond + TIE))
    // refreshes that were missed count too, or a slow machine would wait twice
    if (Math.round((now - this.drawnAt) / refresh) < every) return null
    this.drawnAt = now
    return every > 1 ? every * refresh : 1000 / perSecond
  }

  private note(interval: number) {
    if (this.intervals.push(interval) > SAMPLE) this.sorted.splice(this.sorted.indexOf(this.intervals.shift()!), 1)
    const longer = this.sorted.findIndex(ms => ms > interval)
    this.sorted.splice(longer < 0 ? this.sorted.length : longer, 0, interval)
  }

  /** Draw on the next refresh, whatever the pace. */
  hurry() { this.drawnAt = -Infinity }
}
