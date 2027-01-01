const SCALES = [1, 0.75, 0.5]
const SETTLE_MS = 2000
const WINDOW_MS = 2000
const TOO_SLOW_MS = 40
const STALL_MS = 1000

/** The last resort on Low: draws fewer pixels until the machine keeps up. It never climbs back by itself, so it cannot flicker. */
export class RenderScale {
  private step = 0
  private waited = 0
  private spent = 0
  private frames = 0

  get value() {
    return SCALES[this.step]
  }

  /** Forget the half-measured window, and settle again first. */
  pause() {
    this.waited = this.spent = this.frames = 0
  }

  /** Every pixel again, for a player who has asked. */
  forget() {
    this.step = 0
    this.pause()
  }

  /** Feed one frame; true when the scale has just changed. */
  frame(deltaMs: number): boolean {
    if (deltaMs <= 0 || deltaMs > STALL_MS || this.step === SCALES.length - 1) return false
    this.waited += deltaMs
    if (this.waited < SETTLE_MS) return false
    this.spent += deltaMs
    this.frames += 1
    if (this.spent < WINDOW_MS) return false
    const slow = this.spent / this.frames > TOO_SLOW_MS
    this.spent = this.frames = 0
    if (!slow) return false
    this.step += 1
    this.waited = 0
    return true
  }
}
