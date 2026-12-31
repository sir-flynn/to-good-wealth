import { MathUtils } from 'three'
import { pacing } from './pacing'

/** From the board to the place, and as long home again, so that the light swells on leaving as slowly as it went on arriving. */
export const WAY_S = 8
/** The least a flight may take when it begins part of the way there. */
const LEAST_S = 1.2
/** The globe turns, evening falls and the pins go down before the camera sets off. */
export const TURN_S = 0.9
/** A globe that has half the world to turn takes this much longer. */
const FAR_ROUND_S = 0.9
/** The table's own hour comes back in the last of the way home. */
const MORNING_S = 2
/** The pins come up again just before the end. */
const PINS_S = 0.6
/** When somebody goes home before the camera has left the board. */
const CHANGED_MIND_S = 1

export type Stage = 'turning' | 'out' | 'there' | 'home' | 'over'

const smooth = (t: number) => MathUtils.smoothstep(t, 0, 1)

/** Where a journey is at each moment. It knows nothing of cameras or pictures. */
export class Schedule {
  stage: Stage = 'turning'
  /** How much of the way is behind, 0 at the board and 1 at the place. */
  share = 0
  /** How far the globe has turned to show the place, how far the sky has gone to dusk, and how much of the pins shows. */
  turned = 0
  evening = 0
  pins = 1
  private gone = 0
  /** How much faster than usual its time goes by, once somebody on the way home has been called. */
  private haste = 1
  private seconds: number
  private from = 0
  private duskWas = 0
  private pinsWere = 0

  /** `round` is how far the globe has to turn, as a share of half the way round. */
  constructor(round: number) { this.seconds = TURN_S + FAR_ROUND_S * round }

  /** The globe has turned, and there is nothing to do but wait for the place. */
  get waiting() { return this.stage === 'turning' && this.gone > this.seconds }

  /** Whether the camera is on its way. */
  get flying() { return this.stage === 'out' || this.stage === 'home' }

  /** The camera does not leave the board until the place is `ready`. */
  step(delta: number, ready: boolean) {
    this.gone += delta * this.haste
    const t = Math.min(1, this.gone / this.seconds)
    if (this.stage === 'turning') {
      this.turned = smooth(t)
      this.evening = this.turned
      this.pins = 1 - smooth(Math.min(1, this.gone / TURN_S))
      if (t === 1 && ready) this.leave('out', WAY_S)
    } else if (this.stage === 'out') {
      this.share = MathUtils.lerp(this.from, 1, pacing(t))
      if (t === 1) this.arrive()
    } else if (this.stage === 'home') {
      const left = this.seconds - this.gone
      this.share = this.from * (1 - pacing(t))
      this.evening = this.duskWas * smooth(Math.min(1, left / Math.min(MORNING_S, this.seconds)))
      this.pins = Math.max(this.pinsWere, 1 - smooth(Math.min(1, left / PINS_S)))
      if (t === 1) this.arrive()
    }
  }

  /** Sets off home from wherever it is. `seconds` is for the whole way. Already on the way, it takes no longer than that for the rest. */
  goHome(seconds = WAY_S) {
    if (this.stage === 'over') return
    if (this.stage === 'home') {
      this.haste = Math.max(this.haste, (this.seconds - this.gone) / seconds)
      return
    }
    this.duskWas = this.evening
    this.pinsWere = this.pins
    this.leave('home', this.share > 0 ? Math.max(Math.min(LEAST_S, seconds), seconds * this.share) : CHANGED_MIND_S)
  }

  /** Is there at once, whichever way it was going. */
  arrive() {
    if (this.stage === 'out') Object.assign(this, { stage: 'there', share: 1 })
    else if (this.stage === 'home') Object.assign(this, { stage: 'over', share: 0, evening: 0, pins: 1 })
  }

  private leave(stage: Stage, seconds: number) {
    this.stage = stage
    this.seconds = seconds
    this.from = this.share
    this.gone = 0
  }
}
