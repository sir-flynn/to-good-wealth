import { LEVELS, stepLevel, type Level } from './levels'

export const WINDOW_MS = 2000
export const SETTLE_MS = 3000
const STALL_MS = 250
const STALLS_IN_A_ROW = 4 // fewer are a hidden tab or a long load, not a slow graphics card
const SLOW_MS = 24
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

  constructor(private current: Level, highest: Level) {
    this.ceiling = current === highest ? current : stepLevel(current, 1)
  }

  /** Feed one frame, and whether it was drawn at full resolution; returns the new level when it is time to change. */
  frame(deltaMs: number, fullSize = true): Level | null {
    if (deltaMs > STALL_MS && ++this.stalls >= STALLS_IN_A_ROW) {
      this.stalls = 0
      return this.drop(deltaMs)
    }
    if (deltaMs <= 0 || deltaMs > STALL_MS) {
      this.pause()
      return null
    }
    this.stalls = 0
    this.clock += deltaMs
    if (this.clock < this.settledAt) return null
    this.spent += deltaMs
    this.frames += 1
    if (this.spent < WINDOW_MS) return null
    const average = this.spent / this.frames
    this.spent = this.frames = 0
    return this.judge(average, fullSize)
  }

  /** Forget the half-measured window, for when the tab was hidden. */
  pause() {
    this.spent = this.frames = this.slow = this.smooth = 0
    this.settledAt = Math.max(this.settledAt, this.clock + SETTLE_MS / 3)
  }

  private judge(average: number, fullSize: boolean): Level | null {
    const { trial } = this
    this.trial = null
    if (trial && average > trial.average * HELPED && average <= VERY_SLOW_MS) {
      this.heldAt = average
      this.failures.delete(trial.from)
      return this.change(trial.from)
    }
    if (this.current === TOP && this.below > 0) return this.judgeTop(average)
    if (average > SLOW_MS && average < this.heldAt * WORSE) return null
    this.slow = average > SLOW_MS ? this.slow + 1 : 0
    this.smooth = average < SMOOTH_MS ? this.smooth + 1 : 0
    if (average > VERY_SLOW_MS || this.slow >= SLOW_WINDOWS) return this.drop(average)
    // smooth at a reduced resolution says nothing about a higher level
    if (fullSize && this.smooth >= SMOOTH_WINDOWS) return this.climb(average)
    return null
  }

  /** It costs so much more than the level below that going back is sure to help, so that is not put to the test. */
  private judgeTop(average: number): Level | null {
    this.slow = average > Math.min(TOP_SLOW_MS, this.below * TOP_COST) ? this.slow + 1 : 0
    if (average <= VERY_SLOW_MS && this.slow < SLOW_WINDOWS) return null
    this.failures.set(this.current, { count: TOP_FAILURES, at: this.clock })
    return this.change(stepLevel(this.current, -1))
  }

  private drop(average: number): Level | null {
    if (this.current === LEVELS[0]) return null
    const count = (this.failures.get(this.current)?.count ?? 0) + 1
    this.failures.set(this.current, { count, at: this.clock })
    this.trial = { from: this.current, average }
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
    return this.change(next)
  }

  private change(level: Level): Level {
    this.current = level
    this.slow = this.smooth = 0
    this.settledAt = this.clock + SETTLE_MS
    return level
  }
}
