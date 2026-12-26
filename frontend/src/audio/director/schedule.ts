import { audio } from '..'
import type { Moment } from './events'

const PATIENCE_MS = 2500 // how far behind the board the sound may run

/** Plays moments in order: what follows a roll waits for the piece to arrive, and a new roll clears what is left. */
export class Schedule {
  private timers = new Set<number>()
  private busyUntil = 0

  play({ cues, arriveAt, rolled }: Moment) {
    if (rolled) this.clear()
    const now = performance.now()
    const wait = Math.min(PATIENCE_MS, Math.max(0, this.busyUntil - now))
    this.busyUntil = now + wait + arriveAt
    for (const { id, at, gain, rate } of cues) this.after(wait + at, () => audio.play(id, { gain, rate }))
  }

  /** Runs once the piece has arrived. */
  whenSettled(run: () => void) {
    this.after(Math.max(0, this.busyUntil - performance.now()), run)
  }

  clear() {
    for (const timer of this.timers) clearTimeout(timer)
    this.timers.clear()
    this.busyUntil = 0
  }

  private after(ms: number, run: () => void) {
    const timer = window.setTimeout(() => {
      this.timers.delete(timer)
      run()
    }, ms)
    this.timers.add(timer)
  }
}
