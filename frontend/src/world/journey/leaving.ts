import { MathUtils } from 'three'
import type { Looker } from './hand'
import type { Path } from './path'

/** How many ways of standing are tried between how somebody stands and how they arrived. */
const TRIED = 6
/** Metres: what is brushed by less than this is not noticed. */
const SLIGHT = 0.5
/** Degrees a second, and the longest that a turn may take, in seconds and as a share of a way home that is hurried. */
const [GENTLY, LONGEST_S, MOST_OF_IT] = [90, 1.4, 0.25]
const QUICKEST_S = 0.3

/**
 * How much of the way back to how somebody arrived they have to turn before they set off, 0 to 1. Whoever arrives comes in clear, but behind somebody who has
 * turned round there may be a wall too close and too high to rise over. It is the least that leads through no more than the way they came.
 */
export function turnBack(looker: Looker, wayFrom: (sight: ReturnType<Looker['sight']>) => Pick<Path, 'through'>): number {
  const through = (back: number) => wayFrom(looker.sight(back)).through(looker.solidAt)
  const now = through(0)
  if (now <= SLIGHT) return 0
  const most = through(1) + SLIGHT
  if (now <= most) return 0
  for (let i = 1; i < TRIED; i++) if (through(i / TRIED) <= most) return i / TRIED
  return 1
}

/** Somebody at a place who turns away from what is behind them, before the way home begins. */
export class Turning {
  private gone = 0
  private lasts: number

  /** `seconds` are for the whole way home. */
  constructor(private readonly looker: Looker, private readonly back: number, private seconds: number) {
    this.lasts = Math.max(QUICKEST_S, Math.min(LONGEST_S, (looker.turned * back) / GENTLY, seconds * MOST_OF_IT))
  }

  /** They are in more of a hurry now. */
  hurry(seconds: number) {
    if (seconds >= this.seconds) return
    this.seconds = seconds
    this.lasts = Math.min(this.lasts, Math.max(QUICKEST_S, seconds * MOST_OF_IT))
  }

  /** Returns whether the turn is over. */
  step(delta: number): boolean {
    this.gone = Math.min(1, this.gone + delta / this.lasts)
    return this.gone === 1
  }

  /** What is seen now. */
  sight(): ReturnType<Looker['sight']> { return this.looker.sight(this.back * MathUtils.smoothstep(this.gone, 0, 1)) }

  /** Stands as it is to set off, and says how many seconds are left for the way. */
  end(): number {
    this.looker.goBack(this.back)
    return this.seconds - this.lasts
  }
}
