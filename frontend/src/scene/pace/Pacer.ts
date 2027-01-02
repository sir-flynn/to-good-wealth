import { Beat } from './Beat'
import { FrameTimes } from './FrameTimes'

/**
 * Pictures a second while something moves or a hand is on the picture, while only water, sky and flames do, and while the graphics card is
 * also making a far-off place ready, which then takes a third of the time.
 */
export const PACES = { full: 60, rest: 30, busy: 15 } as const
export type PaceName = keyof typeof PACES

const FIRST_STEP_MS = 1000 / 60

export interface Drawing {
  /** Milliseconds since the last picture. */
  step: number
  /** What to tell those who judge how well the machine keeps up, or 0 when this picture says nothing about it. */
  measured: number
}

/** Decides on every refresh of the screen whether to draw. */
export class Pacer {
  private readonly beat = new Beat()
  private readonly times = new FrameTimes()
  private drawnAt: number | null = null

  tick(now: number, moving: boolean, busy = false): Drawing | null {
    const pace: PaceName = moving ? 'full' : busy ? 'busy' : 'rest'
    const due = this.beat.tick(now, PACES[pace])
    if (due === null) return null
    const step = this.drawnAt === null ? FIRST_STEP_MS : now - this.drawnAt
    this.drawnAt = now
    return { step, measured: this.times.judge(pace, step, due) }
  }

  /** The canvas is to change its size, and until then the last picture is stretched, so draw at once. */
  hurry() { this.beat.hurry() }

  /** The tab was hidden. Whatever was moving catches up, but the gap says nothing about the machine. */
  interrupted() { this.times.forget() }

  /** The picture was held still on purpose, and goes on from where it was. */
  held() {
    this.drawnAt = null
    this.times.forget()
    this.hurry()
  }
}
