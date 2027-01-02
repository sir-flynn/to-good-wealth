import { smoothstep } from '../../environment/math'
import type { DinnerStage } from './evening'
import { AT, breathAt, RESTS_AFTER_S, type Shot, shotAt, VEIL_S, veilAt } from './plan'

/** What the page asks for, as it stands before a picture. */
export interface Wishes { stage: DinnerStage | null; skip: boolean; hurry: boolean }
/** What one picture shows: the board or the evening, and how much of it is behind the veil. */
export interface Picture { stage: DinnerStage; board: boolean; veil: number; moving: boolean; over: boolean }

/** How long the lens takes to begin to breathe, and to stop again. */
const SETTLES_S = 4

/** Where somebody is on the way to the table, at it, and on the way home. It knows time only from the pictures, so it stands still while nobody looks. */
export class Journey {
  private seconds = 0
  /** At the table, until they are seated. */
  private sat = 0
  private stage: DinnerStage = 'up'
  /** A veil that falls by itself and opens on the table or on the board. */
  private cut: { to: 'table' | 'board'; seconds: number } | null = null

  step(delta: number, { stage, skip, hurry }: Wishes): Picture {
    if (hurry && this.cut?.to !== 'board') this.cut = { to: 'board', seconds: this.cut ? VEIL_S / 2 * this.veil() : 0 }
    else if (skip && this.stage === 'up' && !this.cut) this.cut = { to: 'table', seconds: 0 }
    if (stage === 'after' && this.stage === 'table') this.stage = 'after'
    const half = VEIL_S / 2
    if (this.cut) {
      this.cut.seconds += delta
      if (this.cut.to === 'table' && this.stage === 'up' && this.cut.seconds >= half) {
        this.stage = 'table'
        this.seconds = AT.table
      }
      if (this.cut.to === 'board') this.stage = 'home'
    }
    if (this.stage === 'up' || this.stage === 'after' || (this.stage === 'home' && !this.cut)) this.seconds += delta
    if (this.stage === 'up' && this.seconds >= AT.table) {
      this.seconds = AT.table
      this.stage = 'table'
    }
    if (this.stage === 'table') this.sat += delta
    if (this.stage === 'after' && this.seconds >= AT.home) this.stage = 'home'
    const board = this.cut?.to === 'board' ? this.cut.seconds >= half : this.stage === 'up' ? this.seconds < AT.veiled : this.seconds >= AT.end - 0.55
    const over = this.cut?.to === 'board' ? this.cut.seconds >= VEIL_S : this.seconds >= AT.end
    const veil = this.veil()
    if (this.cut?.to === 'table' && this.cut.seconds >= VEIL_S) this.cut = null
    return { stage: this.stage, board, veil, moving: this.stage !== 'table' || this.sat < RESTS_AFTER_S + SETTLES_S || veil > 0, over }
  }

  private veil(): number {
    if (!this.cut) return veilAt(this.seconds)
    return Math.max(0, 1 - Math.abs(this.cut.seconds / (VEIL_S / 2) - 1))
  }

  /** Where the lens is just now. `tall` is how much the window is a tall one. */
  shot(tall: number): Shot {
    const { eye: [x, y, z], at, fov } = shotAt(this.seconds, tall)
    const leaving = 1 - smoothstep(AT.table, AT.table + 3, this.seconds)
    const [bx, by, bz] = breathAt(this.sat, smoothstep(0, SETTLES_S, this.sat) * (1 - smoothstep(RESTS_AFTER_S, RESTS_AFTER_S + SETTLES_S, this.sat)) * leaving)
    return { eye: [x + bx, y + by, z + bz], at, fov }
  }

  /** Goes on for as long as the evening does, for whatever moves by itself. */
  get clock() { return this.seconds + this.sat }
}
