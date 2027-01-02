import { LEVELS, stepLevel, type Level } from './levels'

export const WINDOW_MS = 2000
export const SETTLE_MS = 3000
const STALL_MS = 250
const STALLS_IN_A_ROW = 4 // fewer are a hidden tab or a long load, not a slow graphics card
const SLOW_MS = 24
/** Where a level has more dots than the page has points, it gives those up first, and is kept for as long as that makes thirty pictures a second. */
export const HOLDS_MS = 35
const VERY_SLOW_MS = 40
const SMOOTH_MS = 18
const SLOW_WINDOWS = 2
const SMOOTH_WINDOWS = 6
const RETRY_MS = 120_000
const MAX_FAILURES = 2
const TOP_FAILURES = 1 // the top level costs the most to prepare, so it gets a single chance
const HELPED = 0.9 // a drop has to bring frame time below this share of what it was
const WORSE = 1.15
const TOP_SLOW_MS = 18 // the top level is a luxury, worth having only at sixty frames a second
const TOP_COST = 1.35 // or, on a quicker screen, while it loses little of the smoothness of the level below
const TOP = LEVELS.at(-1)
/** A picture that takes the graphics card itself this long can never be smooth, whatever else holds the page up. */
const HOPELESS_MS = 33

/**
 * Decides when Auto should change level from a stream of frame times. It drops quickly and climbs slowly, waits after
 * every change, and gives up on a level that has been too slow twice, so it cannot swing back and forth. If a drop makes no
 * difference, the frame rate is being held down by something else, such as a battery saver, so it goes back up and stays. The top
 * level is judged more strictly: it has to stay nearly as smooth as the one below.
 */
export class Governor {
  private readonly ceiling: Level
  private readonly failures = new Map<Level, { count: number; at: number }>()
  private clock = 0
  private settledAt = SETTLE_MS
  private spent = 0
  private frames = 0
  private slow = 0
  private smooth = 0
  private stalls = 0
  private trial: { from: Level; average: number } | null = null
  private heldAt = 0 // frame time that dropping a level did not improve
  private below = 0 // frame time on the level that Auto last climbed from
  private climbed = false // to where it is now, from a level that was smooth

  /** What was found out for good about a level, as opposed to a drop that did not help. */
  onLearn: (level: Level, copes: boolean) => void = () => {}

  /** `guess` is where it would have begun without what was learnt the last time, which it may always climb back to. `slowBefore` says how often a level was too much then. */
  constructor(private current: Level, highest: Level, guess = current, slowBefore: (level: Level) => number = () => 0) {
    const next = current === highest ? current : stepLevel(current, 1)
    this.ceiling = LEVELS[Math.max(LEVELS.indexOf(next), LEVELS.indexOf(guess))]
    for (const level of LEVELS) {
      const count = slowBefore(level)
      if (count) this.failures.set(level, { count, at: 0 })
    }
  }

  /** How long the graphics card takes for one picture at this level, once that has been measured. Returns the new level if that is far too long. */
  hear(cardMs: number): Level | null {
    if (cardMs <= HOPELESS_MS || this.current === LEVELS[0]) return null
    this.fail(this.current)
    this.trial = null
    this.onLearn(this.current, false)
    return this.change(stepLevel(this.current, -1))
  }

  private fail(level: Level) {
    this.failures.set(level, { count: (this.failures.get(level)?.count ?? 0) + 1, at: this.clock })
  }

  /** Feed one frame, whether it was drawn at full resolution, and how long it may take; returns the new level when it is time to change. Nothing is judged while it may take for ever. */
  frame(deltaMs: number, fullSize = true, slowMs = SLOW_MS): Level | null {
    if (deltaMs > STALL_MS && ++this.stalls >= STALLS_IN_A_ROW) {
      this.stalls = 0
      return this.drop(deltaMs)
    }
    if (deltaMs <= 0 || deltaMs > STALL_MS) {
      this.pause()
      return null
    }
    this.stalls = 0
    if (slowMs === Infinity) {
      this.pause() // what was a trial goes on with the pictures after this
      return null
    }
    this.clock += deltaMs
    if (this.clock < this.settledAt) return null
    this.spent += deltaMs
    this.frames += 1
    if (this.spent < WINDOW_MS) return null
    const average = this.spent / this.frames
    this.spent = this.frames = 0
    return this.judge(average, fullSize, slowMs)
  }

  /** Forget the half-measured window, for when the tab was hidden. */
  pause() {
    this.spent = this.frames = this.slow = this.smooth = 0
    this.settledAt = Math.max(this.settledAt, this.clock + SETTLE_MS / 3)
  }

  /** The player has every dot back. What was measured with fewer says nothing now, so it settles before it judges. What it knows of the levels stays. */
  settle() {
    this.pause()
    this.stalls = this.heldAt = 0
    this.trial = null
    this.settledAt = this.clock + SETTLE_MS
  }

  private judge(average: number, fullSize: boolean, mostMs: number): Level | null {
    const { trial } = this
    const slowMs = this.climbed ? Math.min(mostMs, SLOW_MS) : mostMs // a finer level that is only bearable is no gain on one that was smooth and had all its dots
    this.trial = null
    const holds = slowMs > SLOW_MS && average <= slowMs // it was not in vain if this level does all that is asked of it
    if (trial && !holds && average > trial.average * HELPED && average <= VERY_SLOW_MS) {
      this.heldAt = average
      this.failures.delete(trial.from)
      return this.change(trial.from)
    }
    if (trial && trial.average <= VERY_SLOW_MS) this.onLearn(trial.from, false)
    if (this.current === TOP && this.below > 0) return this.judgeTop(average)
    if (average > slowMs && average < this.heldAt * WORSE) return null
    this.slow = average > slowMs ? this.slow + 1 : 0
    this.smooth = average < SMOOTH_MS ? this.smooth + 1 : 0
    if (average > Math.max(VERY_SLOW_MS, slowMs) || this.slow >= SLOW_WINDOWS) return this.drop(average)
    // smooth at a reduced resolution says nothing about a higher level
    if (fullSize && this.smooth >= SMOOTH_WINDOWS) {
      this.onLearn(this.current, true)
      return this.climb(average)
    }
    return null
  }

  /** It costs so much more than the level below that going back is sure to help, so that is not put to the test. */
  private judgeTop(average: number): Level | null {
    this.slow = average > Math.min(TOP_SLOW_MS, this.below * TOP_COST) ? this.slow + 1 : 0
    if (average <= VERY_SLOW_MS && this.slow < SLOW_WINDOWS) return null
    this.failures.set(this.current, { count: TOP_FAILURES, at: this.clock })
    this.onLearn(this.current, false)
    return this.change(stepLevel(this.current, -1))
  }

  private drop(average: number): Level | null {
    if (this.current === LEVELS[0]) return null
    this.fail(this.current)
    this.trial = { from: this.current, average }
    if (average > VERY_SLOW_MS) this.onLearn(this.current, false) // whoever leaves the page now should not go through it again
    return this.change(stepLevel(this.current, -1))
  }

  private climb(average: number): Level | null {
    this.smooth = 0
    if (this.current === this.ceiling) return null
    const next = stepLevel(this.current, 1)
    const failed = this.failures.get(next)
    const chances = next === TOP ? TOP_FAILURES : MAX_FAILURES
    if (failed && (failed.count >= chances || this.clock - failed.at < RETRY_MS)) return null
    this.below = average
    this.change(next)
    this.climbed = true
    return next
  }

  private change(level: Level): Level {
    this.current = level
    this.climbed = false
    this.slow = this.smooth = 0
    this.settledAt = this.clock + SETTLE_MS
    return level
  }
}
