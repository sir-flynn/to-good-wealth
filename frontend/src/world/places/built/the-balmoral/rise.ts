import type { Point, Spot } from '../../kit/building/Faces'
import { Kit, type Parapet } from '../../kit/building/Kit'
import type { Placing, Stand } from '../../kit/parts'
import type { Mass } from '../../plain/Mass'
import { surround } from '../../kit/building/classical'
import type { Shape } from '../../kit/shape'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { PALE, PALER, SOOT, UNDER } from './measures'

// Everything in this folder is drawn from nought at the street before the door. The street's true height is added here, once, when it is set down.

/** A spot of the street before the door. */
const DOOR = [0, -42] as const
/** What lies flat on the ground throws no shadow. */
export const LAID = 'own ground'
const CLEAR = ['glassroof', 'rooms', 'railing', 'shine', 'stain']
/** These have to know how high over the street they are. */
const SITED = ['sandstone', 'dressed', 'fronts']
/** Stone of these colours frames and crowns things, and is rubbed smooth. */
const SMOOTH = [PALE, PALER]
const cut = (finish: string, colour: string) => (finish === 'sandstone' && SMOOTH.includes(colour) ? 'dressed' : finish)

type Head = 'plain' | 'hood' | 'gable' | 'bow'
/** A frame is drawn on this wall, its middle 3 along it and its foot at nought, and then set down wherever one like it is wanted. */
const EASEL = wall([3, 0], [-3, 0])

/** The kit, whose pale stone is smooth, and whose windows have rooms behind them. */
export class StoneKit extends Kit {
  override quad(...[finish, a, b, c, d, colour, ...rest]: Parameters<Kit['quad']>) { super.quad(cut(finish, colour), a, b, c, d, colour, ...rest) }
  override tri(finish: string, a: Point, b: Point, c: Point, colour: string) { super.tri(cut(finish, colour), a, b, c, colour) }
  protected override bag(finish: string) { return super.bag(finish === 'window' ? 'rooms' : finish) }
}

/** With window frames that are drawn once for each size and set down many times, and balusters that are turned stone where there is room for them. */
export class StreetKit extends StoneKit {
  readonly frames = new Map<string, { draw: (k: Kit) => void; stands: Stand[] }>()
  readonly balusters: Stand[] = []
  /** High and Ultra have true balusters and carving. */
  rich = false

  frame(W: Wall, { s, w, y0, y1 }: Opening, head: Head, out = 0, colour = PALE) {
    if (!this.fine) return
    const high = Math.round((y1 - y0) * 100) / 100
    const key = `${head} frame ${w.toFixed(2)} ${high} ${colour}`
    let found = this.frames.get(key)
    if (!found) this.frames.set(key, found = {
      draw: (k) => {
        surround(k, EASEL, { s: 3, w, y0: 0, y1: high }, head, { colour, finish: 'sandstone' })
        const [a, b] = [3 - w / 2 - w * 0.2, 3 + w / 2 + w * 0.2]
        k.block('sandstone', EASEL, a, b, -0.17, 0, -0.05, 0.15, colour) // its sill, and the soot that runs from under it
        k.quad('stain', EASEL.at(b, -1.15, 0.012), EASEL.at(a, -1.15, 0.012), EASEL.at(a, -0.17, 0.012), EASEL.at(b, -0.17, 0.012), '#14120f', [[1, 0], [0, 0], [0, 1], [1, 1]])
      },
      stands: [],
    })
    const [u, v] = W.spot(s, out)
    found.stands.push({ at: [u, y0, v], turn: Math.atan2(W.facing[0], W.facing[1]) })
  }

  override parapet(outline: readonly Spot[], y: number, about: Parapet = {}) {
    const { style, h = 0.95, closed = false, piers = true, colour = PALE } = about
    if (!this.rich || style !== 'turned') return super.parapet(outline, y, about)
    this.sweep('dressed', outline, [[0.05, y], [0.05, y + 0.14], [-0.17, y + 0.14]], colour, closed)
    this.sweep('dressed', outline, [[-0.17, y + h - 0.16], [0.09, y + h - 0.16], [0.09, y + h], [-0.2, y + h], [-0.2, y + h - 0.16]], colour, closed)
    outline.forEach((a, i) => {
      if (i === outline.length - 1 && !closed) return
      const W = wall(a, outline[(i + 1) % outline.length])
      const n = Math.floor((W.length - 0.5) / 0.3)
      if (piers) for (const s of i === outline.length - 2 && !closed ? [0, W.length] : [0]) this.block('dressed', W, s - 0.2, s + 0.2, y, y + h + 0.03, -0.24, 0.1, colour, 'b')
      for (let j = 0; j < n; j++) {
        const [u, v] = W.spot(W.length / 2 + (j - (n - 1) / 2) * 0.3, -0.06)
        this.balusters.push({ at: [u, y + 0.14, v], size: [1, h - 0.3, 1] })
      }
    })
  }
}

export interface Site extends Omit<Work, 'k'> {
  k: StreetKit
  /** How high the street lies on the map. */
  base: number
  /** The ground at a spot, from the street up. */
  down(u: number, v: number): number
  /** Many of one thing, made of any number of finishes, from nought at the street. */
  many(key: string, draw: (k: Kit) => void, stands: readonly Stand[], about?: Partial<Placing>): void
  /** Many plain faces of one finish. */
  mass(name: string, mass: Mass, finish: string, casts?: boolean): void
  /** A lamp, from the street up. */
  lamp(u: number, y: number, v: number, round?: boolean): void
}

/** Builds from the street up, and then lifts all of it to where the street lies. */
export function fromStreet(work: Work, build: (site: Site) => void) {
  const base = work.at(...DOOR) + UNDER
  const k = new StreetKit(work.random)
  k.fine = work.detail.mouldings
  k.rich = work.detail.corners
  k.trim = { finish: 'sandstone', colour: PALE, reveal: SOOT }
  const lifted = (shape: Shape): Shape => {
    const { array } = shape.attributes.position
    for (let i = 1; i < array.length; i += 3) array[i] += base
    const [x, y, z, radius] = shape.ball
    return { ...shape, ball: [x, y + base, z, radius] }
  }
  /** Tells every corner of stone how high the street lies. */
  const sited = (finish: string, shape: Shape): Shape => (SITED.includes(finish)
    ? { ...shape, attributes: { ...shape.attributes, street: { array: new Float32Array(shape.attributes.position.array.length / 3).fill(base), size: 1 } } } : shape)
  const site: Site = {
    ...work, k, base,
    down: (u, v) => work.at(u, v) - base,
    lamp: (u, y, v, round = true) => void work.lamps.push({ u, y: y + base, v, round }),
    mass(name, mass, finish, casts = false) {
      const shape = mass.shape()
      if (shape) work.to.add(sited(finish, lifted(shape)), { name: `own ${name}`, frame: 'building', finish, casts, receives: true })
    },
    many(key, draw, stands, about) {
      if (!stands.length) return
      const raised = stands.map(({ at: [u, y, v], ...rest }): Stand => ({ ...rest, at: [u, y + base, v] }))
      const one = new StoneKit(() => 0.5)
      one.fine = k.fine
      draw(one)
      for (const { finish, shape } of one.raise()) work.to.crowd(work.to.shape(`${key} ${finish}`, () => sited(finish, shape)), raised, { name: `own ${key} ${finish}`, frame: 'building', finish, casts: k.fine && !CLEAR.includes(finish), receives: true, ...about })
    },
  }
  build(site)
  site.many('baluster', (f) => f.lathe('sandstone', 0, 0, [[0.07, 0], [0.045, 0.12], [0.085, 0.36], [0.05, 0.72], [0.045, 0.86], [0.075, 1]], PALE, 6), k.balusters, { casts: false })
  for (const [key, { draw, stands }] of k.frames) site.many(key, draw, stands, { name: `own frames ${key}`, casts: false })
  for (const { group, finish, shape } of k.raise()) work.to.add(sited(finish, lifted(shape)), { name: `${group} ${finish}`, frame: 'building', finish, casts: !CLEAR.includes(finish) && group !== LAID, receives: true })
}
