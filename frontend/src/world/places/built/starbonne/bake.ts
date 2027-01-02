import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import { Kit } from '../../kit/building/Kit'
import type { Collector } from '../../kit/parts'
import type { Random } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'

// A glass house at dusk is seen by its own lamps, and there are some forty of them. Their light is worked out here, once, corner by corner
// of every face, and travels with the shape: so the rooms glow at every level, and no lamp costs the card anything.

/** What a face is made of: see `built` in glow.ts, which draws them by these numbers. */
export const STUFF = {
  plaster: 0, battens: 1, slabs: 2, boards: 3, walnut: 4, stone: 5, tiles: 6, cloth: 7, bronze: 8, turf: 9, gravel: 10, soil: 11, lamp: 12, windows: 13, tower: 14, setts: 15, sedum: 16, rug: 17, glassy: 18,
} as const
export type Stuff = keyof typeof STUFF

type Box = { low: Point; high: Point }
/** A lamp, or a row of them from one end to another, that shines on what lies within its box and no farther, as walls do not let it by. */
export interface Lamp extends Box { from: Point; to?: Point; colour: string; power: number; /** How softly it falls off, in metres. */ soft?: number }
/** A space with a roof over it: the light that is thrown about in it, and how much of the sky reaches its back and its front. */
export interface Room extends Box { fill?: string; strength?: number; open: readonly [back: number, front: number] }

const inside = ({ low, high }: Box, p: Point) => p.every((value, i) => value > low[i] && value < high[i])
const touches = ({ low, high }: Box, points: readonly Point[]) => [0, 1, 2].every((i) => Math.max(...points.map((p) => p[i])) > low[i] && Math.min(...points.map((p) => p[i])) < high[i])
const light = (colour: string, power: number) => new Color(colour).multiplyScalar(power).toArray()
/** Along a row of lamps, this many are reckoned with. */
const ALONG = 6
/** Position, normal, metres and colour, as they lie one after another in a corner. */
type Corner = readonly number[]
const between = (a: Corner, b: Corner): Corner => a.map((value, i) => (value + b[i]) / 2)

export class Baker {
  readonly k: Kit
  private readonly lamps: { box: Box; spots: Point[]; rgb: number[]; soft: number }[] = []
  private readonly rooms: { room: Room; rgb: number[] }[] = []

  /** `fine` is how long a face may be, in metres, before it is cut for its light. */
  constructor(random: Random, private readonly fine: number) { this.k = new Kit(random) }

  lamp({ from, to, colour, power, low, high, soft = 1 }: Lamp) {
    const spots = to ? Array.from({ length: ALONG }, (_, i): Point => [0, 1, 2].map((n) => from[n] + (to[n] - from[n]) * (i + 0.5) / ALONG) as unknown as Point) : [from]
    this.lamps.push({ box: { low, high }, spots, rgb: light(colour, power / spots.length), soft })
  }

  room(room: Room) { this.rooms.push({ room, rgb: room.fill ? light(room.fill, room.strength ?? 1) : [0, 0, 0] }) }

  private shine(p: Point, n: Point): number[] {
    const sum = [0, 0, 0]
    let open = 1
    for (const { room, rgb } of this.rooms) if (inside(room, p)) {
      const [back, front] = room.open
      const t = (p[2] - room.low[2]) / (room.high[2] - room.low[2])
      open = Math.min(open, back + (front - back) * t * t)
      rgb.forEach((value, i) => { sum[i] += value })
    }
    for (const { box, spots, rgb, soft } of this.lamps) if (inside(box, p)) for (const spot of spots) {
      const way = [spot[0] - p[0], spot[1] - p[1], spot[2] - p[2]]
      const far = Math.hypot(...way) || 1
      const falls = Math.max(0, (way[0] * n[0] + way[1] * n[1] + way[2] * n[2]) / far * 0.85 + 0.15) / (far * far + soft)
      rgb.forEach((value, i) => { sum[i] += value * falls })
    }
    return [...sum, open]
  }

  /** Hands over all that its kit has made, lit. */
  raise(to: Collector, { casts = true, plain = false } = {}) {
    const groups = new Map<string, Record<'position' | 'normal' | 'metres' | 'color' | 'glow' | 'stuff' | 'index', number[]>>()
    const known = new Map<string, number>()
    for (const { group, finish, shape: { attributes: { position, normal, metres, color } } } of this.k.raise()) {
      const bag = groups.get(group) ?? { position: [], normal: [], metres: [], color: [], glow: [], stuff: [], index: [] }
      groups.set(group, bag)
      const corner = (i: number): Corner => [position, normal, metres, color].flatMap(({ array, size }) => [...array.subarray(i * size, (i + 1) * size)])
      const add = (face: readonly Corner[]) => {
        const middle = [0, 1, 2].map((i) => (face[0][i] + face[1][i] + face[2][i]) / 3)
        for (const each of face) {
          const key = `${group} ${finish} ${each.map((value) => Math.round(value * 1000)).join()}`
          const shared = known.get(key) // neighbouring pieces of one face share their corners
          if (shared !== undefined) {
            bag.index.push(shared)
            continue
          }
          known.set(key, bag.stuff.length)
          bag.index.push(bag.stuff.length)
          const at = [0, 1, 2].map((i) => each[i] + (middle[i] - each[i]) * 0.03) as unknown as Point // a corner belongs to the room its face is in
          bag.position.push(each[0], each[1], each[2])
          bag.normal.push(each[3], each[4], each[5])
          bag.metres.push(each[6], each[7])
          bag.color.push(each[8], each[9], each[10])
          bag.glow.push(...(plain ? [0, 0, 0, 1] : this.shine(at, [each[3], each[4], each[5]])))
          bag.stuff.push(STUFF[finish as Stuff])
        }
      }
      const cut = (a: Corner, b: Corner, c: Corner, deep: number) => {
        const long = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))
        const most = Math.max(...long)
        const points = [a, b, c] as unknown as Point[]
        if (plain || deep > 9 || most < this.fine * 1.5 || finish === 'lamp' || ![...this.lamps.map(({ box }) => box), ...this.rooms.map(({ room }) => room)].some((box) => touches(box, points))) return void add([a, b, c])
        const [p, q, r] = most === long[0] ? [a, b, c] : most === long[1] ? [b, c, a] : [c, a, b]
        const half = between(p, q)
        cut(p, half, r, deep + 1)
        cut(half, q, r, deep + 1)
      }
      for (let i = 0; i < position.array.length / 3; i += 3) cut(corner(i), corner(i + 1), corner(i + 2), 0)
    }
    for (const [name, { position, normal, metres, color, glow, stuff, index }] of groups) {
      to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2), color: values(color, 3), glow: values(glow, 4), stuff: values(stuff, 1) }, index),
        { name, frame: 'building', finish: 'built', casts, receives: true })
    }
  }
}
