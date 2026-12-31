// Keeps the towns on the board as the game says they are: has each drawn, hands it over a little at a time and puts it in place of the last.
import { Group, type PerspectiveCamera, Vector3 } from 'three'
import { TOWN_SCALE, type TownPlace, type Vec3 } from '../layout'
import { characterOn } from './seed'
import { describeTown, type Town } from './describe'
import type { Shape } from './draw/statue'
import type { Detail, DrawnTown } from './draw/town'
import type { BlockPlace, BoardTowns, Drawing } from './handle'
import type { Lot } from './plans/plan'
import type { Resident } from './residents'
import type { Studio } from './studio'

/** A camera this near to the middle of a town looks at it closely, if no other is nearer the middle of the picture. The one it was looking at has some start on the rest, so that it does not waver. */
const [CLOSE, LOYAL] = [16, 3]
/** Deep enough that the tallest town starts out of sight. */
const DEPTH = 3.6
const SETTLED = 0.005
/** Milliseconds to wait after the first failure in a row, and after the second. After the third there are no towns. */
const PATIENCE_MS = [1000, 5000]
/** Metres that a block sinks, which takes the tallest thing on it out of sight. */
const SINKS = 42
/** However low the sun, some of its light comes over the roofs. */
const LOWEST_SUN = 0.24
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
}

type Way = 'far' | 'near'
interface Standing { form: Form; key: string; town: Town; blocks: BlockPlace[] }
interface Plot { resident: Resident; /** What the town was described from. */ from: string; town: Town; place: TownPlace; group: Group; standing: Record<Way, Standing | null>; shown: Standing | null }
interface Job { id: string; way: Way; key: string; next: Standing | null }

const named = (id: string, way: Way) => `${id} ${way}`

export class Keeper {
  readonly group = new Group()
  private readonly plots = new Map<string, Plot>()
  private wanted: Wanted | null = null
  private job: Job | null = null
  private close: string | null = null
  private clock = 0
  private failures = 0
  private waitUntil = 0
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
      const { id, street, town: owned } = resident
      const place = places.get(id)!
      let plot = this.plots.get(id)
      const from = JSON.stringify([seed, owned])
      const town = plot?.from === from ? plot.town : describeTown(seed, characterOn(street, seed), owned)
      if (!plot) {
        plot = { resident, from, town, place, group: new Group(), standing: { far: null, near: null }, shown: null }
        plot.group.position.y = -DEPTH
        this.group.add(plot.group)
        this.plots.set(id, plot)
      }
      Object.assign(plot, { resident, from, town, place })
      plot.group.position.x = place.position[0]
      plot.group.position.z = place.position[2]
      plot.group.rotation.y = place.rotation
    }
    this.handle.stand(places)
  }

  /** Once for each picture, before it is drawn. Says whether anything is rising. */
  tick(delta: number, moment: Moment): boolean {
    if (this.over || !this.wanted) return false
    this.choose(moment)
    this.work()
    this.clock = moment.still ? this.clock : (this.clock + delta) % 3600
    let rising = false
    for (const [id, plot] of this.plots) {
      const { shown, group, place } = plot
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
      this.handle.raised(id).forEach((share, at) => { uSunk.value[at] = (1 - share) * SINKS })
    }
    return rising
  }

  dispose() {
    this.over = true
    this.job?.next?.form.dispose()
    this.job = null
    for (const [id, plot] of this.plots) this.clear(id, plot)
    this.studio.dispose()
    this.handle.clear()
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

  private leave(id: string, plot: Plot) {
    const { near } = plot.standing
    plot.standing.near = null
    this.reveal(id, plot)
    if (near) this.drop(near)
    this.studio.forget(named(id, 'near'))
  }

  private keyOf({ town, resident: { colour, piece } }: Plot, way: Way) { return JSON.stringify([town, colour, piece, this.wanted![way]]) }

  /** The next that is not as it should be: mine, then the one that is looked at closely, then that of whoever is playing, then the rest. */
  private next(): Job | null {
    const { myId, turnId } = this.wanted!
    const order: [id: string | null, way: Way][] = [
      [myId, 'far'], [this.close, 'far'], [this.close, 'near'], [turnId, 'far'], ...[...this.plots.keys()].map((id): [string, Way] => [id, 'far']),
    ]
    for (const [id, way] of order) {
      const plot = id !== null && this.plots.get(id)
      if (!plot || this.handle.held(id)) continue
      const key = this.keyOf(plot, way)
      if (plot.standing[way]?.key !== key) return { id, way, key, next: null }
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
    const { id, way, next } = this.job
    if (!next) return
    const plot = this.plots.get(id)
    if (!plot || this.handle.held(id) || (way === 'near' && this.close !== id)) {
      next.form.dispose()
      if (way === 'near') this.studio.forget(named(id, way))
      this.job = null
    } else if (next.form.step()) {
      const last = plot.standing[way]
      plot.standing[way] = next
      this.job = null
      this.reveal(id, plot)
      if (last) this.drop(last)
    }
  }

  private begin(job: Job) {
    const { id, way } = job
    const { town, resident: { colour, piece }, place } = this.plots.get(id)!
    const detail = this.wanted![way]
    this.studio.draw({ of: named(id, way), town, colour, detail, statue: this.shapeOf(piece) }).then(({ drawn, blocks, tops }) => {
      if (this.job !== job) return
      this.failures = 0
      job.next = { form: this.makeForm(drawn, detail), key: job.key, town, blocks: blocks.map((lot, i) => onBoard(lot, place, tops[i])) }
    }).catch((error: unknown) => {
      if (this.job !== job) return
      this.job = null
      this.waitUntil = performance.now() + (PATIENCE_MS[this.failures++] ?? Infinity)
      if (this.failures <= PATIENCE_MS.length) return
      console.warn('The game goes on without its towns.', error)
      this.dispose()
    })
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
    this.handle.show(id, { town: best.town, near: best === near, blocks: best.blocks, drawing: best.form })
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

/** Where a block of a plan stands on the board, by the middle of its ground. `top` is that of the highest thing on it, in metres above the water. */
export function onBoard({ at: [x, z], turn, high, wide, deep }: Lot, { position, rotation }: TownPlace, top: number): BlockPlace {
  const [mx, mz] = [x - (Math.sin(turn) * deep) / 2, z - (Math.cos(turn) * deep) / 2]
  const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)]
  const middle: Vec3 = [
    position[0] + (mx * cos + mz * sin) * TOWN_SCALE, position[1] + high * TOWN_SCALE, position[2] + (mz * cos - mx * sin) * TOWN_SCALE,
  ]
  return { position: middle, rotation: rotation + turn, wide: wide * TOWN_SCALE, deep: deep * TOWN_SCALE, high: (top - high) * TOWN_SCALE }
}
