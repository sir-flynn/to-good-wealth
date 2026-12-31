import { Group, type IUniform, type PerspectiveCamera } from 'three'
import type { Preset } from '../../../settings/quality'
import { whileMoving } from '../../pace/leases'
import type { Spot } from '../../spaces'
import type { Budget } from '../budget'
import type { Ground } from '../shows/ground'
import { Outlook } from './Outlook'
import { Pace } from './Pace'
import { type Patch, Patches } from './Patches'
import { Ribbon, RIBBON_SECONDS } from './Ribbon'
import { Rostrum } from './Rostrum'
import { type Spark, type SparkLook, Sparks } from './Sparks'

type Look = Omit<SparkLook, 'room'> & Partial<Pick<Preset, 'detail' | 'surface'>>
interface Step { at: number; run: () => void }

/** Holds everything celebrations are made of, ready before the first one, and costs nothing while there is none. */
export class Stage {
  readonly group = new Group()
  readonly outlook: Outlook
  readonly pace = new Pace()
  readonly rostrum: Rostrum
  /** Sparks in one firework on this level. */
  readonly shell: number
  now = 0
  private readonly clock = { value: 0 }
  private readonly calm = { value: 0 }
  private readonly sparks: Sparks
  private readonly patches: Patches
  private readonly ribbon: Ribbon
  private steps: Step[] = []
  private until = 0
  private readonly tell = whileMoving('show')

  constructor(camera: PerspectiveCamera, { shell, room }: Budget, { detail = 'high', surface = 'fine', ...look }: Look, { lamps, stars }: Record<'lamps' | 'stars', IUniform<number>>) {
    this.shell = shell
    this.outlook = new Outlook(camera)
    this.sparks = new Sparks({ room, ...look }, { now: this.clock, lamps, stars })
    this.patches = new Patches(look.bloom, { now: this.clock, calm: this.calm, lamps })
    this.ribbon = new Ribbon(look.bloom, lamps)
    this.rostrum = new Rostrum(detail, surface)
    this.group.add(this.rostrum.group, this.patches.mesh, this.ribbon.mesh, this.sparks.group)
    this.group.visible = false
  }

  /** Still light that comes and goes slowly, for players who have asked for less motion. */
  set still(still: boolean) { this.calm.value = still ? 1 : 0 }

  spark(spark: Spark) {
    this.sparks.add(this.now, spark)
    this.lasts((spark.wait ?? 0) + spark.life)
  }

  patch(patch: Patch) {
    this.patches.add(this.now, patch)
    this.lasts((patch.wait ?? 0) + patch.life)
  }

  ribbonFrom(spot: Spot, colour: string, width: number) {
    this.ribbon.light(this.now, spot, colour, width)
    this.lasts(RIBBON_SECONDS)
  }

  /** Brings the stage for a speech up beside a space. Returns whether it is still there for that speech. */
  raise(ground: Ground, seconds: number): () => boolean {
    this.lasts(seconds)
    // seen from high above, the far side of the board is close under the panel at the top
    const low = this.outlook.steep && ground.out[1] < 0
    return this.rostrum.raise(this.now, ground, seconds, { still: this.calm.value > 0, low })
  }

  /** Runs something later, by the clock of the picture, so that it keeps step on a slow device. */
  after(seconds: number, run: () => void) {
    this.steps.push({ at: this.now + seconds, run })
    this.lasts(seconds)
  }

  advance(delta: number) {
    if (!this.group.visible) return
    this.tell(true)
    this.now += delta
    const due = this.steps.filter(step => step.at <= this.now)
    if (due.length) this.steps = this.steps.filter(step => step.at > this.now)
    for (const { run } of due) run()
    this.clock.value = this.now
    this.ribbon.advance(this.now)
    this.rostrum.advance(this.now)
    if (this.now > this.until) this.clear()
  }

  /** The clock starts again from nothing, so that it stays exact however long the game. */
  clear() {
    this.group.visible = false
    this.tell(false)
    this.now = this.until = this.clock.value = 0
    this.steps = []
    this.pace.clear()
    this.sparks.clear()
    this.patches.clear()
    this.ribbon.clear()
    this.rostrum.clear()
  }

  dispose() {
    this.tell(false)
    this.sparks.dispose()
    this.patches.dispose()
    this.ribbon.dispose()
    this.rostrum.dispose()
  }

  private lasts(seconds: number) {
    this.until = Math.max(this.until, this.now + seconds)
    this.group.visible = true
    this.tell(true)
  }
}
