import { useBoard } from '../../store'
import type { Celebration } from '../celebration'
import type { Occasion, Occasions } from './occasions'

const PATIENCE_MS = 2500 // how far behind the board a celebration may run

/** Sets each celebration off in its turn, once the dice and the pieces have come to rest. */
export class Prompter {
  private readonly waiting = new Set<() => void>()
  private busyUntil = 0

  constructor(private readonly start: (celebration: Celebration) => void) {}

  cue({ found, arriveAt }: Occasions) {
    const now = performance.now()
    const wait = Math.min(PATIENCE_MS, Math.max(0, this.busyUntil - now))
    this.busyUntil = now + wait + arriveAt
    for (const occasion of found) this.later(wait, occasion)
  }

  clear() {
    for (const forget of [...this.waiting]) forget()
    this.busyUntil = 0
  }

  private later(wait: number, { celebration, at }: Occasion) {
    const timer = setTimeout(() => {
      forget()
      // the ribbon runs out with the piece rather than after it
      if (celebration.kind === 'escape') this.start(celebration)
      else this.whenStill(() => this.start(celebration))
    }, wait + at)
    const forget = () => {
      clearTimeout(timer)
      this.waiting.delete(forget)
    }
    this.waiting.add(forget)
  }

  /** On a slow device a piece arrives later than the clock says. */
  private whenStill(run: () => void) {
    if (!useBoard.getState().moving.length) return run()
    const stop = useBoard.subscribe(({ moving }) => {
      if (moving.length) return
      forget()
      run()
    })
    const forget = () => {
      stop()
      this.waiting.delete(forget)
    }
    this.waiting.add(forget)
  }
}
