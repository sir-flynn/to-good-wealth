// Keeps the towns on the board as the game says they are: has each drawn, hands it over a little at a time and puts it in place of the last.
import { Group, type PerspectiveCamera, Vector3 } from 'three'
import { TOWN_SCALE, type TownPlace, type Vec3 } from '../layout'
import { characterOn } from './seed'
import { describeTown, type Town } from './describe'
import { dig } from './draw/material'
import type { Shape } from './draw/statue'
import type { Detail, DrawnTown } from './draw/town'
import type { BlockPlace, BoardTowns, Drawing } from './handle'
import type { Lot } from './plans/plan'
import type { Resident } from './residents'
import { BLOCKS } from './weights'
import type { Studio } from './studio'

/** A camera this near to the middle of a town looks at it closely, if no other is nearer the middle of the picture. The one it was looking at has some start on the rest, so that it does not waver. */
const [CLOSE, LOYAL] = [16, 3]
/** Deep enough that the tallest town starts out of sight. */
const DEPTH = 3.6
const SETTLED = 0.005
/** Milliseconds to wait before a drawing that has failed is tried again, longer each time. Meanwhile the others go on. */
const PATIENCE_MS = [1000, 4000, 10_000, 30_000, 60_000, 120_000]
/** While nothing has ever been drawn the fault is not one town's, so there is a wait before the next too, and an end after so many failures of each. */
const [BREATH_MS, TRIES] = [500, 4]
/** Metres that a block sinks, which takes the tallest thing on it out of sight. */
const SINKS = 42
/** However low the sun, some of its light comes over the roofs. */
const LOWEST_SUN = 0.24
/** Seconds in which its shade and lamplight come back once a block stands where it belongs. */
const SHADE_SECONDS = 0.6
const UPRIGHT = new Vector3(0, 1, 0)
const [ahead, away] = [new Vector3(), new Vector3()]

/** A drawing on its way to the graphics card, or there already. */
export interface Form extends Drawing {
  /** Hands over one picture's worth, and says whether it is ready to be seen. */
  step(): boolean
  dispose(): void
}
export type MakeForm = (drawn: DrawnTown, detail: Detail) => Form

export interface Wanted {
  seed: number
  residents: readonly Resident[]
  /** Where each has theirs, by id. */
  places: ReadonlyMap<string, TownPlace>
  /** Whose is drawn first, and then whose turn it is. */
  myId: string | null
  turnId: string | null
  far: Detail
  near: Detail
}
export interface Moment {
  camera: Pick<PerspectiveCamera, 'position' | 'getWorldDirection'>
  /** Whose town the camera has been sent to, if anybody's. */
  visited: string | null
  sun: Vector3
  lamps: number
  still: boolean
  /** False while something else has the whole picture. Nothing is begun or handed over then. */
  shown: boolean
}

type Way = 'far' | 'near'
/** All that a drawing is made from but for its detail. The key says the same in one word. */
interface Look { key: string; town: Town; colour: string; piece: Resident['piece'] }
interface Standing { form: Form; look: Look; detail: Detail; lots: readonly Lot[]; blocks: BlockPlace[] }
interface Plot { from: string; look: Look; place: TownPlace; group: Group; standing: Record<Way, Standing | null>; shown: Standing | null; /** How much of its shade each block has. */ shades: number[] }
interface Job { id: string; way: Way; look: Look; detail: Detail; /** Makes the form, once the worker has drawn it. */ make: (() => Standing) | null; next: Standing | null }

const named = (id: string, way: Way) => `${id} ${way}`

export class Keeper {
  readonly group = new Group()
  private readonly plots = new Map<string, Plot>()
  private wanted: Wanted | null = null
  private job: Job | null = null
  private close: string | null = null
  private clock = 0
  private readonly troubles = new Map<string, { failures: number; until: number }>()
  private waitUntil = 0
  private everDrawn = false
  private givenUp = false
  private over = false

  constructor(
    private readonly studio: Studio, private readonly makeForm: MakeForm, private readonly shapeOf: (piece: Resident['piece']) => Shape,
    private readonly handle: BoardTowns,
  ) {}

  /** Says what the towns are to be from now on. They follow one at a time. */
  want(wanted: Wanted) {
    if (this.over) return
    this.wanted = wanted
    const { seed, residents, places } = wanted
    for (const [id, plot] of this.plots) if (!residents.some((resident) => resident.id === id)) this.clear(id, plot)
    for (const resident of residents) {
      const { id, street, colour, piece, town: owned } = resident
      const place = places.get(id)!
      let plot = this.plots.get(id)
      const from = JSON.stringify([seed, street, colour, piece, owned])
      const look = plot?.from === from ? plot.look : lookOf(describeTown(seed, characterOn(street, seed), owned), colour, piece)
      if (!plot) {
        plot = { from, look, place, group: new Group(), standing: { far: null, near: null }, shown: null, shades: Array<number>(BLOCKS).fill(1) }
        plot.group.position.y = -DEPTH
        this.group.add(plot.group)
        this.plots.set(id, plot)
      }
      Object.assign(plot, { from, look, place })
      plot.group.position.x = place.position[0]
      plot.group.position.z = place.position[2]
      plot.group.rotation.y = place.rotation
    }
    if (!this.givenUp) this.handle.stand(places)
  }

  /** The network is back, so nothing that failed has to wait any longer. */
  retry() {
    if (this.over) return
    this.troubles.clear()
    this.waitUntil = 0
    if (!this.givenUp) return
    this.givenUp = false
    if (this.wanted) this.handle.stand(this.wanted.places)
  }

  /** Once for each picture, before it is drawn. Says whether anything is rising. */
  tick(delta: number, moment: Moment): boolean {
    if (this.over || this.givenUp || !this.wanted || !moment.shown) return false
    this.choose(moment)
    this.work()
    this.clock = moment.still ? this.clock : (this.clock + delta) % 3600
    let rising = false
    for (const [id, plot] of this.plots) {
      const { shown, group, place, shades } = plot
      if (!shown) continue
      group.position.y = moment.still ? 0 : group.position.y * Math.exp(-3 * delta)
      if (group.position.y > -SETTLED) group.position.y = 0
      rising ||= group.position.y < 0
      const { uClock, uLamps, uSun, uSunk } = shown.form.light
      uClock.value = this.clock
      uLamps.value = moment.lamps
      uSun.value.copy(moment.sun).applyAxisAngle(UPRIGHT, -place.rotation)
      uSun.value.y = Math.max(LOWEST_SUN, uSun.value.y)
      uSun.value.normalize()
      this.handle.raised(id).forEach((share, at) => {
        uSunk.value[at] = (1 - share) * SINKS
        shades[at] = moment.still ? share : Math.min(share, shades[at] + delta / SHADE_SECONDS)
        rising ||= shades[at] < share
      })
      dig(shown.form.light, shown.lots, shades.map((share) => (1 - share) * SINKS))
    }
    return rising
  }

  /** `lost` is when only the graphics card has gone, and somebody else is about to go on from here. */
  dispose(lost = false) {
    this.over = true
    this.job?.next?.form.dispose()
    this.job = null
    for (const [id, plot] of this.plots) this.clear(id, plot)
    this.studio.dispose()
    this.handle.clear(lost)
  }

  /** Whose town is looked at closely, and so is to be drawn finely: whoever is asked for, whoever is visited, or whoever the camera is near. */
  private choose({ camera, visited }: Moment) {
    let [by, least]: [string | null, number] = [null, Infinity]
    camera.getWorldDirection(ahead)
    for (const [id, { place }] of this.plots) {
      away.set(...place.position).sub(camera.position)
      const [far, along] = [away.length(), away.dot(ahead)]
      const start = id === this.close ? LOYAL : 0
      if (along <= 0 || far > CLOSE + start) continue
      const aside = Math.sqrt(Math.max(0, far * far - along * along)) - start
      if (aside < least) [by, least] = [id, aside]
    }
    const close = [this.handle.nearAsked, visited, by].find((id) => id !== null && this.plots.has(id)) ?? null
    if (close === this.close) return
    const [left, plot] = [this.close, this.close && this.plots.get(this.close)]
    this.close = close
    if (left && plot) this.leave(left, plot)
  }

  /** Lets go of the fine drawing. If the other is still of an earlier town it stays until that has been drawn, or the town would go back in time. */
  private leave(id: string, plot: Plot) {
    const { near, far } = plot.standing
    if (near && far && near.look.key !== far.look.key && far.look.key !== this.aim(id, plot)?.key) return
    plot.standing.near = null
    this.reveal(id, plot)
    if (near) this.drop(near)
    this.studio.forget(named(id, 'near'))
  }

  /** What a town is to look like now: as the game says or, while it is held, as it was last seen. Null for one that is held and was never seen. */
  private aim(id: string, { look, shown }: Plot): Look | null {
    if (!this.handle.held(id)) return look
    if (shown) return shown.look
    const before = this.handle.before(id)
    return before && lookOf(before, look.colour, look.piece)
  }

  /**
   * The next that is not as it should be: the fine drawing that somebody is looking at, mine, the one that is looked at closely, that of whoever is
   * playing, then the rest.
   */
  private next(): Job | null {
    const { myId, turnId } = this.wanted!
    const now = performance.now()
    const order: [id: string | null, way: Way][] = [
      ...(this.close && this.plots.get(this.close)?.standing.near ? [[this.close, 'near'] as [string, Way]] : []),
      [myId, 'far'], [this.close, 'far'], [this.close, 'near'], [turnId, 'far'], ...[...this.plots.keys()].map((id): [string, Way] => [id, 'far']),
    ]
    for (const [id, way] of order) {
      const plot = id !== null && this.plots.get(id)
      if (!plot || now < (this.troubles.get(named(id, way))?.until ?? 0)) continue
      const [look, detail, { [way]: standing }] = [this.aim(id, plot), this.wanted![way], plot.standing]
      if (look && !(standing && standing.look.key === look.key && standing.detail === detail)) return { id, way, look, detail, make: null, next: null }
    }
    return null
  }

  private work() {
    if (!this.job) {
      if (performance.now() < this.waitUntil) return
      this.job = this.next()
      if (this.job) this.begin(this.job)
      return
    }
    const { id, way, look, make, next } = this.job
    if (!make) return
    const plot = this.plots.get(id)
    if (!plot || (this.handle.held(id) && this.aim(id, plot)?.key !== look.key) || (way === 'near' && this.close !== id)) {
      next?.form.dispose()
      if (way === 'near') this.studio.forget(named(id, way))
      this.job = null
    } else if (!next) {
      this.job.next = make()
    } else if (next.form.step()) {
      const last = plot.standing[way]
      plot.standing[way] = next
      this.job = null
      this.reveal(id, plot)
      if (last) this.drop(last)
      if (way === 'far' && this.close !== id && plot.standing.near) this.leave(id, plot)
    }
  }

  private begin(job: Job) {
    const { id, way, look, detail } = job
    const { town, colour, piece } = look
    const { place } = this.plots.get(id)!
    this.studio.draw({ of: named(id, way), town, colour, detail, statue: this.shapeOf(piece) }).then(({ drawn, blocks, tops }) => {
      if (this.job !== job) return
      this.everDrawn = true
      this.troubles.delete(named(id, way))
      job.make = () => ({ form: this.makeForm(drawn, detail), look, detail, lots: blocks, blocks: blocks.map((lot, i) => onBoard(lot, place, tops[i])) })
    }).catch((error: unknown) => {
      if (this.job !== job) return
      this.job = null
      this.failed(named(id, way), error)
    })
  }

  private failed(name: string, error: unknown) {
    const now = performance.now()
    const failures = (this.troubles.get(name)?.failures ?? 0) + 1
    this.troubles.set(name, { failures, until: now + PATIENCE_MS[Math.min(failures, PATIENCE_MS.length) - 1] })
    if (this.everDrawn) return
    this.waitUntil = now + BREATH_MS
    if ([...this.plots.keys()].some((id) => (this.troubles.get(named(id, 'far'))?.failures ?? 0) < TRIES)) return
    console.warn('The game goes on without its towns.', error)
    this.givenUp = true
    this.handle.stand(new Map())
  }

  /** Shows the finest drawing there is of a town, and hides the other. */
  private reveal(id: string, plot: Plot) {
    const { standing: { far, near }, group } = plot
    const best = near ?? far
    if (best === plot.shown) return
    if (plot.shown) group.remove(plot.shown.form.mesh)
    plot.shown = best
    if (!best) return
    group.add(best.form.mesh)
    this.handle.show(id, { town: best.look.town, near: best === near, blocks: best.blocks, drawing: best.form })
  }

  private drop({ form }: Standing) {
    form.mesh.removeFromParent()
    form.dispose()
  }
  private clear(id: string, plot: Plot) {
    for (const way of ['far', 'near'] as const) {
      const standing = plot.standing[way]
      if (standing) this.drop(standing)
      this.studio.forget(named(id, way))
    }
    this.group.remove(plot.group)
    this.plots.delete(id)
  }
}

const lookOf = (town: Town, colour: string, piece: Look['piece']): Look => ({ key: JSON.stringify([town, colour, piece]), town, colour, piece })

/** Where a block of a plan stands on the board, by the middle of its ground. `top` is that of the highest thing on it, in metres above the water. */
export function onBoard({ at: [x, z], turn, high, wide, deep }: Lot, { position, rotation }: TownPlace, top: number): BlockPlace {
  const [mx, mz] = [x - (Math.sin(turn) * deep) / 2, z - (Math.cos(turn) * deep) / 2]
  const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)]
  const middle: Vec3 = [
    position[0] + (mx * cos + mz * sin) * TOWN_SCALE, position[1] + high * TOWN_SCALE, position[2] + (mz * cos - mx * sin) * TOWN_SCALE,
  ]
  return { position: middle, rotation: rotation + turn, wide: wide * TOWN_SCALE, deep: deep * TOWN_SCALE, high: (top - high) * TOWN_SCALE }
}
