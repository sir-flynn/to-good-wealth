import { Kit } from '../../kit/building/Kit'
import type { Point, Spot } from '../../kit/building/Faces'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Random } from '../../kit/random'
import type { Collector } from '../../kit/parts'
import { shapeOf } from '../../kit/shape'
import { block, facing, plate, turned, welded } from './draw'
import { IRON } from './measures'

// A house of the old town, from a few words about it. Every one is put up straight, and bent a little when all stand.

export interface House {
  /** The middle of the foot of its front, and the way that looks: 0 towards v, 90 towards u. */
  at: Spot
  faces: number
  wide: number
  deep: number
  /** The height of the street at its front, and of the lowest ground about it. */
  y: number
  low?: number
  /** Metres of each storey, and how many windows each has, or where they are from its middle. */
  storeys: readonly number[]
  bays: number | readonly (readonly number[])[]
  wall: 'stucco' | 'brick' | 'stone'
  colour: string
  trim?: string
  /** How high its roof stands over the eaves, and which way its ridge runs: along the street, or back from it. */
  rise: number
  ridge?: 'along' | 'back'
  tiles?: string
  slates?: true
  dormers?: number
  /** Chimneys by their place along the front, from -1 to 1. */
  stacks?: readonly number[]
  /** A shop in its lowest storey, and the colour of its timber. */
  shop?: string
  /** Its door, from the middle, and the colour. */
  door?: readonly [at: number, colour: string]
  /** The upper storeys stand out so far over the street. */
  jetty?: number
  /** Size of its windows, and panes across and up. */
  pane?: readonly [wide: number, high: number, across: number, up: number]
  /** Windows in its ends, as they look from the front: left, right. And in its back. */
  ends?: readonly [boolean, boolean]
  behind?: boolean
  awning?: readonly [string, string]
  lean?: readonly [u: number, v: number, slope: number]
}

const ORANGE = '#bd6a3c'
const SOOT = '#5d4a40'

interface Frame { spot(p: number, q: number): Spot; at(p: number, y: number, q: number): Point; way(p: number, y: number, q: number): Point }
/** p is to the right of whoever looks at the front, and q goes back from it. */
const frameOf = ({ at: [u, v], faces }: House): Frame => {
  const t = faces * Math.PI / 180
  const [fu, fv] = [Math.sin(t), Math.cos(t)]
  const spot = (p: number, q: number): Spot => [u + fv * p - fu * q, v - fu * p - fv * q]
  return { spot, at: (p, y, q) => [spot(p, q)[0], y, spot(p, q)[1]], way: (p, y, q) => [fv * p - fu * q, y, -fu * p - fv * q] }
}

export function raise(k: Kit, house: House, random: Random, near = true) {
  const { wide, deep, y, low = y - 1, storeys, bays, colour, trim = '#dedace', rise, ridge = 'along', stacks = [], shop, door, jetty = 0, pane = [0.95, 1.45, 3, 4], ends = [false, false], behind = false } = house
  const f = frameOf(house)
  const half = wide / 2
  const finish = house.wall
  /** A wall with its windows. Far off on small screens they lie flat on it, as nobody sees how deep they are. */
  const front = (W: Wall, y0: number, y1: number, list: readonly Opening[]) => {
    if (near || k.fine) return k.front(finish, W, y0, y1, list, colour)
    k.face(finish, W, 0, W.length, y0, y1, 0, colour)
    for (const { s, w, y0: a, y1: b, ...glazing } of list) k.pane(W, s - w / 2, s + w / 2, a, b, 0.02, glazing)
  }
  k.trim = { finish: 'painted', colour: trim, reveal: finish === 'brick' ? '#8d6a55' : '#b5ada0' }
  const eaves = y + storeys.reduce((sum, each) => sum + each, 0)
  const [w, h, nx, ny] = pane
  const placed = (floor: number): readonly number[] => (typeof bays === 'number' ? Array.from({ length: bays }, (_, i) => (i + 0.5) / bays * wide - half) : bays[Math.min(floor, bays.length - 1)] ?? [])
  const windows = (floor: number, foot: number, spots: readonly number[], middle: number, sign: number): Opening[] => spots.map((p) => {
    const high = Math.min(h * (floor > 1 ? 0.86 : 1), storeys[floor] - 1.05) * (0.96 + random() * 0.07)
    const sill = foot + (storeys[floor] - high) * 0.52
    return { s: middle + sign * p, w: w * (0.94 + random() * 0.12), y0: sill, y1: sill + high, nx, ny, floor, recess: finish === 'brick' ? 0.1 : 0.14, sill: near }
  })

  // the front, storey by storey
  let foot = y
  storeys.forEach((storey, floor) => {
    const out = floor ? -jetty : 0
    const W = wall(f.spot(half, out), f.spot(-half, out))
    const base = floor ? foot : low
    if (!floor && shop) {
      k.front(finish, W, base, y - 0.02, [], colour)
      shopfront(k, W, y, storey, shop, near)
    } else {
      const open = placed(floor).filter((p) => floor || !door || Math.abs(p - door[0]) > 0.95)
      const list = windows(floor, foot, open, half, -1)
      if (!floor && door) list.push({ s: half - door[0], w: 1, y0: y + 0.12, y1: y + 2.15, nx: 1, ny: 1, recess: 0.16, sill: false, dark: true })
      front(W, base, foot + storey, list)
      if (near && k.fine) for (const each of list) if (each.sill && finish !== 'stucco') k.block('stone', W, each.s - each.w / 2 - 0.1, each.s + each.w / 2 + 0.1, each.y1, each.y1 + 0.2, -0.02, 0.025, '#b39c7c')
      if (!floor && door) doorway(k, W, half - door[0], y, door[1], trim)
    }
    if (floor === 1 && jetty) facing(k, 'boards', [f.at(-half, foot, -jetty), f.at(half, foot, -jetty), f.at(half, foot, 0), f.at(-half, foot, 0)], '#4f463c', [0, -1, 0])
    foot += storey
  })

  // its ends and its back
  const end = (side: number, glazed: boolean) => {
    const W = side < 0 ? wall(f.spot(-half, 0), f.spot(-half, deep)) : wall(f.spot(half, deep), f.spot(half, 0))
    let up = y
    const list: Opening[] = []
    storeys.forEach((storey, floor) => {
      if (glazed && floor) list.push(...windows(floor, up, [-deep * 0.24, deep * 0.24], deep / 2, 1))
      up += storey
    })
    front(W, low, eaves, list)
    if (jetty) facing(k, finish, [f.at(side * half, y + storeys[0], -jetty), f.at(side * half, y + storeys[0], 0), f.at(side * half, eaves, 0), f.at(side * half, eaves, -jetty)], colour, f.way(side, 0, 0))
  }
  end(-1, ends[0])
  end(1, ends[1])
  const back = wall(f.spot(-half, deep), f.spot(half, deep))
  const rear: Opening[] = []
  let up = y
  if (behind) storeys.forEach((storey, floor) => {
    rear.push(...windows(floor, up, placed(floor).length ? placed(floor) : [0], half, 1))
    up += storey
  })
  front(back, low, eaves, rear)
  roof(k, house, f, eaves, near)
  for (const p of stacks) stack(k, f, p * (half - 0.45), ridge === 'along' ? deep / 2 : deep * 0.4, eaves + rise * (ridge === 'along' ? 0.72 : Math.max(0.1, 0.9 - Math.abs(p))), eaves + rise + 1, near)
  if (house.awning) awning(k, wall(f.spot(half, 0), f.spot(-half, 0)), wide, y + 2.55, house.awning)
}

/** Sloping tiles as thick as they are, with their underside at the eaves, and gables or ends below them. */
function roof(k: Kit, { wide, deep, rise, ridge = 'along', tiles = ORANGE, slates, colour, jetty = 0, dormers = 0, wall: finish, trim = '#dedace' }: House, f: Frame, eaves: number, near: boolean) {
  const along = ridge === 'along'
  /** a runs along the ridge, b across it. */
  const [[a0, a1], [b0, b1]] = along ? [[-wide / 2, wide / 2], [-jetty, deep]] : [[-jetty, deep], [-wide / 2, wide / 2]]
  const at = (a: number, y: number, b: number): Point => (along ? f.at(a, y, b) : f.at(b, y, a))
  const way = (a: number, y: number, b: number): Point => (along ? f.way(a, y, b) : f.way(b, y, a))
  const middle = (b0 + b1) / 2
  const half = (b1 - b0) / 2
  const [over, verge] = [0.28, 0.14]
  const drop = rise / half * over
  const laid = slates ? 'slate' : 'tiles'
  const long = a1 - a0 + verge * 2
  const slope = Math.hypot(half + over, rise + drop)
  for (const side of [-1, 1]) {
    const [low, top] = [middle + side * (half + over), eaves + rise]
    facing(k, laid, [at(a0 - verge, eaves - drop, low), at(a1 + verge, eaves - drop, low), at(a1 + verge, top, middle), at(a0 - verge, top, middle)], tiles, way(0, 1, side * 0.5), [[0, 0], [long, 0], [long, slope], [0, slope]])
    if (!near) continue
    // its thickness, its underside and a gutter
    facing(k, 'lead', [at(a0 - verge, eaves - drop, low), at(a1 + verge, eaves - drop, low), at(a1 + verge, eaves - drop - 0.1, low), at(a0 - verge, eaves - drop - 0.1, low)], SOOT, way(0, 0, side))
    facing(k, 'lead', [at(a0 - verge, eaves - drop - 0.1, low), at(a1 + verge, eaves - drop - 0.1, low), at(a1 + verge, eaves, middle + side * half), at(a0 - verge, eaves, middle + side * half)], '#4a4038', [0, -1, 0])
    for (const [a, out] of [[a0 - verge, -1], [a1 + verge, 1]] as const) {
      facing(k, 'painted', [at(a, eaves - drop - 0.1, low), at(a, eaves - drop + 0.01, low), at(a, top + 0.01, middle), at(a, top - 0.12, middle)], trim, way(out, 0, 0))
      facing(k, 'lead', [at(a, eaves - drop - 0.1, low), at(a, top - 0.12, middle), at(a - out * verge, top - 0.12, middle), at(a - out * verge, eaves - drop - 0.1, low)], '#4a4038', [0, -1, 0])
    }
    if (k.fine) {
      const g = low + side * 0.06
      for (const [p, q, r, s, face] of [[low, low + side * 0.12, 0, 0, way(0, -1, 0)], [low + side * 0.12, low + side * 0.12, 0, 0.1, way(0, 0, side)], [low + side * 0.12, low + side * 0.02, 0.1, 0.1, way(0, 1, 0)]] as const) facing(k, 'iron', [at(a0, eaves - drop - 0.1 + r, p), at(a1, eaves - drop - 0.1 + r, p), at(a1, eaves - drop - 0.1 + s, q), at(a0, eaves - drop - 0.1 + s, q)], IRON, face)
      if (along && side < 0) {
        const [u, v] = f.spot(a1 - 0.18, g + 0.14)
        turned(k, 'iron', u, v, [[0.045, eaves - 7.4], [0.045, eaves - drop - 0.06]], IRON, 5)
      }
    }
  }
  for (const a of [a0, a1]) {
    const face = way(a === a0 ? -1 : 1, 0, 0)
    const [p, q, r] = [at(a, eaves, b0), at(a, eaves, b1), at(a, eaves + rise - 0.05, middle)]
    facing(k, finish, [p, q, r, r], colour, face, [[0, eaves], [b1 - b0, eaves], [half, eaves + rise], [half, eaves + rise]])
  }
  for (const side of near ? [-1, 1] : []) facing(k, laid, [at(a0 - verge, eaves + rise - 0.06, middle + side * 0.16), at(a1 + verge, eaves + rise - 0.06, middle + side * 0.16), at(a1 + verge, eaves + rise + 0.09, middle), at(a0 - verge, eaves + rise + 0.09, middle)], slates ? '#8b6a5a' : '#a75a34', way(0, 1, side))
  if (!along) return
  for (let i = 0; i < dormers; i++) dormer(k, f, ((i + 0.5) / dormers - 0.5) * wide * 0.86, middle - half * 0.66, eaves + rise * 0.34, rise / half, tiles, laid, trim)
}

/** A window in the roof under a small gable of its own. */
function dormer(k: Kit, f: Frame, p: number, q: number, y: number, pitch: number, tiles: string, laid: string, trim: string) {
  const [w, h, peak] = [0.56, 1.02, 0.44]
  const back = (up: number) => q + up / pitch
  const W = wall(f.spot(p + w, q), f.spot(p - w, q))
  k.front('stucco', W, y - 0.1, y + h, [{ s: w, w: 0.78, y0: y + 0.1, y1: y + h - 0.1, nx: 2, ny: 3, floor: 2, recess: 0.06, sill: false }], trim)
  facing(k, 'stucco', [f.at(p - w, y + h, q), f.at(p + w, y + h, q), f.at(p, y + h + peak, q), f.at(p, y + h + peak, q)], trim, f.way(0, 0, -1))
  for (const side of [-1, 1]) {
    facing(k, 'lead', [f.at(p + side * w, y - 0.1, q), f.at(p + side * w, y + h, q), f.at(p + side * w, y + h, back(h)), f.at(p + side * w, y + h, back(h))], '#6f6c69', f.way(side, 0, 0))
    const [e, over] = [w + 0.14, 0.14]
    facing(k, laid, [f.at(p + side * e, y + h - 0.11, q - over), f.at(p, y + h + peak, q - over), f.at(p, y + h + peak, back(h + peak)), f.at(p + side * e, y + h - 0.11, back(h - 0.11))], tiles, f.way(side, 1, 0), [[0, 0], [0, 0.8], [1.6, 0.8], [1.4, 0]])
    facing(k, 'lead', [f.at(p + side * e, y + h - 0.12, q - over), f.at(p, y + h + peak - 0.01, q - over), f.at(p, y + h + peak - 0.01, q), f.at(p + side * e, y + h - 0.12, q)], '#4a4038', f.way(0, -1, 0))
    facing(k, 'painted', [f.at(p + side * e, y + h - 0.2, q - over), f.at(p + side * e, y + h - 0.1, q - over), f.at(p, y + h + peak + 0.01, q - over), f.at(p, y + h + peak - 0.1, q - over)], trim, f.way(0, 0, -1))
  }
}

/** A chimney of brick with its ledge, and red pots on it. */
function stack(k: Kit, f: Frame, p: number, q: number, foot: number, top: number, near: boolean) {
  const [a, b] = [0.36, near ? 0.72 : 0.6]
  const box = (x: number, z: number, y0: number, y1: number, colour: string, cap: boolean) => {
    const ring = [f.spot(p + x, q - z), f.spot(p - x, q - z), f.spot(p - x, q + z), f.spot(p + x, q + z)]
    ring.forEach((each, i) => k.face('brick', wall(each, ring[(i + 1) % 4]), 0, i % 2 ? z * 2 : x * 2, y0, y1, 0, colour))
    if (!cap) return
    facing(k, 'lead', ring.map(([u, v]): Point => [u, y1, v]) as [Point, Point, Point, Point], '#7c6a5c', [0, 1, 0])
    facing(k, 'lead', ring.map(([u, v]): Point => [u, y0, v]) as [Point, Point, Point, Point], '#5c4c42', [0, -1, 0])
  }
  box(a, b, foot, top, '#96593f', true)
  if (near) box(a + 0.07, b + 0.07, top - 0.3, top - 0.12, '#a5674a', true)
  for (const d of near ? [-0.45, 0, 0.45] : [-0.3, 0.3]) {
    const [u, v] = f.spot(p, q + d)
    turned(k, 'lead', u, v, [[0.15, top], [0.12, top + 0.42], [0.155, top + 0.46], [0.155, top + 0.54], [0.09, top + 0.54]], ['#b5603a', '#c27a4e', '#a5532f'][Math.round(d * 2.3) + 1] ?? '#b5603a', k.fine ? 8 : 5)
  }
}

/** A painted shop: a base, thin posts, small panes, a door set back, and a plain board over all. It has no name on it. */
function shopfront(k: Kit, W: Wall, y: number, high: number, colour: string, near: boolean) {
  const [m, long] = [W.length / 2, W.length - 0.3]
  const [s0, s1] = [m - long / 2, m + long / 2]
  const head = y + high - 0.52
  if (!near) {
    const windows = [-1, 1].map((side) => ({ s: m + side * long * 0.27, w: long * 0.34, y0: y + 0.7, y1: head, nx: 3, ny: 2, type: 5, recess: 0.12, sill: false }))
    const glass = [...windows, { s: m, w: 0.9, y0: y + 0.05, y1: head - 0.2, nx: 1, ny: 2, type: 5, recess: 0.2, sill: false }]
    if (k.fine) return k.front('painted', W, y - 0.4, y + high, glass, colour)
    k.face('painted', W, 0, W.length, y - 0.4, y + high, 0, colour)
    for (const { s, w, y0, y1, ...glazing } of glass) k.pane(W, s - w / 2, s + w / 2, y0, y1, 0.02, glazing)
    return
  }
  k.face('painted', W, 0, W.length, y - 0.05, y + high, -0.3, '#3a3430')
  for (const [a, b] of [[0, s0], [s1, W.length]]) k.block('stone', W, a, b, y - 0.05, y + high, -0.3, 0, '#a89a86')
  const door = [m - 0.5, m + 0.5] as const
  for (const [a, b] of [[s0, door[0]], [door[1], s1]] as const) {
    k.block('painted', W, a, b, y - 0.3, y + 0.62, -0.3, 0.02, colour)
    k.block('painted', W, a, b, y + 0.62, y + 0.7, -0.3, 0.09, colour)
    k.pane(W, a + 0.05, b - 0.05, y + 0.7, head, -0.06, { nx: 4, ny: 3, type: 5, floor: 0 })
    for (const s of [a, b]) k.block('painted', W, s - 0.07, s + 0.07, y + 0.1, head, -0.1, 0.05, colour)
  }
  k.face('painted', W, ...door, y, y + 2.05, -0.28, colour)
  k.pane(W, door[0] + 0.14, door[1] - 0.14, y + 0.9, y + 1.95, -0.26, { nx: 2, ny: 3, type: 5 })
  k.pane(W, ...door, y + 2.1, head, -0.27, { nx: 2, ny: 1, type: 5 })
  k.block('painted', W, 0.06, W.length - 0.06, head, y + high - 0.1, -0.05, 0.07, colour)
  k.block('painted', W, 0, W.length, y + high - 0.1, y + high + 0.02, -0.05, 0.22, colour, '')
}

function doorway(k: Kit, W: Wall, s: number, y: number, colour: string, trim: string) {
  k.face('painted', W, s - 0.5, s + 0.5, y, y + 2.14, -0.1, colour)
  if (k.fine) for (const [a, b] of [[-0.38, -0.05], [0.05, 0.38]]) for (const [c, d] of [[0.25, 0.95], [1.1, 1.95]]) k.face('painted', W, s + a, s + b, y + c, y + d, -0.085, '#2a2724')
  if (k.fine) plate(k, 'painted', W, block(s - 0.64, y, s + 0.64, y + 2.34), [block(s - 0.5, y + 0.02, s + 0.5, y + 2.15)], -0.05, 0.06, trim)
  k.block('stone', W, s - 0.65, s + 0.65, y - 0.4, y + 0.1, 0, 0.35, '#a89a86')
}

/** A cloth over a shop, striped, with a hanging edge. */
function awning(k: Kit, W: Wall, wide: number, y: number, [a, b]: readonly [string, string]) {
  const n = Math.round((wide - 0.6) / 0.34)
  const each = (wide - 0.6) / n
  for (let i = 0; i < n; i++) {
    const [s0, s1, tone] = [0.3 + i * each, 0.3 + (i + 1) * each, i % 2 ? a : b]
    k.quad('canvas', W.at(s1, y - 0.5, 1.25), W.at(s0, y - 0.5, 1.25), W.at(s0, y, 0.08), W.at(s1, y, 0.08), tone)
    k.quad('canvas', W.at(s1, y - 0.7, 1.25), W.at(s0, y - 0.7, 1.25), W.at(s0, y - 0.5, 1.25), W.at(s1, y - 0.5, 1.25), tone)
  }
}

/** How far a house leans from upright along u and along v, and how much its floors slope to one side, for each metre. */
type Lean = NonNullable<House['lean']>

/** Puts up many houses, each leaning a little its own way, as two hundred years have made them: straight things stay straight, and no two are level. */
export function street(to: Collector, houses: readonly (readonly [House, boolean])[], random: Random, fine: boolean, name: string) {
  const all = new Map<string, Record<string, { arrays: ArrayLike<number>[]; size: number }>>()
  for (const [house, near] of houses) {
    const k = new Kit(random)
    k.fine = fine
    raise(k, house, random, near)
    const { at: [u0, v0], y: y0, faces } = house
    const some = (): number => (random() - 0.5) * 0.022
    const [lu, lv, slope]: Lean = house.lean ?? [some(), some(), some() * 0.8]
    const [p, q] = [Math.cos(faces * Math.PI / 180), -Math.sin(faces * Math.PI / 180)]
    for (const { finish, shape } of k.raise()) {
      const { array } = shape.attributes.position
      for (let i = 0; i < array.length; i += 3) {
        const [u, y, v] = [array[i], array[i + 1], array[i + 2]]
        const up = Math.max(0, y - y0)
        array.set([u + lu * up, y + slope * ((u - u0) * p + (v - v0) * q) * Math.min(1, up / 3), v + lv * up], i)
      }
      const mass = all.get(finish) ?? Object.fromEntries(Object.entries(shape.attributes).map(([key, { size }]) => [key, { arrays: [], size }]))
      all.set(finish, mass)
      for (const [key, { array: part }] of Object.entries(shape.attributes)) mass[key].arrays.push(part)
    }
  }
  for (const [finish, attributes] of all) {
    const shape = shapeOf(Object.fromEntries(Object.entries(attributes).map(([key, { arrays, size }]) => {
      const array = new Float32Array(arrays.reduce((sum, each) => sum + each.length, 0))
      let at = 0
      for (const each of arrays) {
        array.set(each, at)
        at += each.length
      }
      return [key, { array, size }]
    })))
    to.add(welded(shape, finish), { name: `${name} ${finish}`, frame: 'building', finish, casts: finish !== 'window', receives: true })
  }
}
