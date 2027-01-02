import { MathUtils } from 'three'
import type { Looker } from './hand'
import type { Path } from './path'
import { atOnce, type Pieces, within } from './pieces'

/** How many ways of standing are tried between how somebody stands and how they arrived. */
const TRIED = 6
/** Metres: what is brushed by less than this is not noticed. */
const SLIGHT = 0.5
/** Degrees a second, and the longest that a turn may take, in seconds and as a share of a way home that is hurried. */
const [GENTLY, LONGEST_S, MOST_OF_IT] = [90, 1.4, 0.25]
const QUICKEST_S = 0.3
/** Milliseconds of a picture that may go into working out the way home, to begin with and once somebody has stood for so many seconds. The last piece that is begun takes a little longer. */
const [WORKS_MS, THEN_MS, STANDS_S] = [1.5, 3, 0.5]
/** At least this share of the seconds is left for the way, however long the work took. */
const LEAVES = 0.5

/** How far somebody has to turn back before they set off, 0 to 1, and the way home from there. */
export interface WayHome { back: number; path: Path }

/**
 * How much of the way back to how somebody arrived they have to turn before they set off, 0 to 1. Whoever arrives comes in clear, but behind somebody who has
 * turned round there may be a wall too close and too high to rise over. It is the least that leads through no more than the way they came.
 */
export function* wayHome(looker: Looker, wayFrom: (sight: ReturnType<Looker['sight']>) => Pieces<Path>): Pieces<WayHome> {
  const tried = function* (back: number) {
    const path = yield* wayFrom(looker.sight(back))
    return { back, path, through: yield* path.throughInPieces(looker.solidAt) }
  }
  const now = yield* tried(0)
  if (now.through <= SLIGHT) return now
  const arrived = yield* tried(1)
  const most = arrived.through + SLIGHT
  if (now.through <= most) return now
  for (let i = 1; i < TRIED; i++) {
    const turned = yield* tried(i / TRIED)
    if (turned.through <= most) return turned
  }
  return arrived
}

/** Only how far, at once. */
export const turnBack = (looker: Looker, wayFrom: (sight: ReturnType<Looker['sight']>) => Path): number =>
  atOnce(wayHome(looker, function* (sight) { return wayFrom(sight) })).back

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

  private get share() { return this.back * MathUtils.smoothstep(this.gone, 0, 1) }

  /** What is seen now. */
  sight(): ReturnType<Looker['sight']> { return this.looker.sight(this.share) }

  /** Stands as it does now, and says how many seconds that took. */
  stop(): number {
    this.looker.goBack(this.share)
    return this.gone * this.lasts
  }

  /** Stands as it is to set off, and says how many seconds are left for the way. */
  end(): number {
    this.looker.goBack(this.back)
    return this.seconds - this.lasts
  }
}

/** Somebody who is about to go home. They stand as they are while the way is worked out, a little in each picture, and then turn away from what is behind them, if they have to. */
export class Leaving {
  private way: WayHome | null = null
  private turning: Turning | null = null
  private spent = 0

  /** `seconds` are for the whole way home, and the work and the turn are taken off them. */
  constructor(private readonly looker: Looker, private work: Pieces<WayHome>, private seconds: number) {}

  /** They are in more of a hurry now. */
  hurry(seconds: number) {
    this.seconds = Math.min(this.seconds, seconds)
    this.turning?.hurry(seconds)
  }

  /** The picture has another shape, so that the way has to be worked out again, from how they stand by now. */
  again(work: Pieces<WayHome>) {
    this.spent += this.turning?.stop() ?? 0
    this.turning = null
    this.work = work
  }

  /** Returns whether they can set off. */
  step(delta: number): boolean {
    if (this.turning) return this.turning.step(delta)
    this.spent += delta
    this.way = within(this.work, this.spent < STANDS_S ? WORKS_MS : THEN_MS)
    if (!this.way?.back) return this.way !== null
    this.turning = new Turning(this.looker, this.way.back, this.left)
    return false
  }

  private get left() { return Math.max(this.seconds * LEAVES, this.seconds - this.spent) }

  /** What is seen now. */
  sight(): ReturnType<Looker['sight']> { return this.turning?.sight() ?? this.looker.sight() }

  /** Stands as it is to set off, and says which way it is and how many seconds are left for it. */
  end(): { path: Path; seconds: number } {
    return { path: this.way!.path, seconds: this.turning?.end() ?? this.left }
  }
}
