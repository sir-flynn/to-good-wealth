import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { standOf } from '../../kit/land/planting'
import { smooth } from '../../kit/noise'
import type { Stand } from '../../kit/parts'
import { type Finesse, leaves } from '../../kit/plants/crowns'
import { grow } from '../../kit/plants/kinds'
import { BARK, COLUMNS, MANY, ROWS } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import { shapeOf, type Shape, values } from '../../kit/shape'
import type { Work } from '../kind'
import type { House } from './casements'
import { drape } from './drape'
import { Clay } from './clay'
import { RIDGES } from './land'
import { gallopAt } from './path'
import { CLUMP } from './measures'
import { sheep } from './people'

const tone = (r: number, g: number, b: number, light = 1) => new Color(r * light, g * light, b * light)

/** The kit's broad tree as a beech: leaves of one colour, on a smooth grey stem. */
function beech(fine: Finesse, [lr, lg, lb]: readonly [number, number, number]): Shape {
  const { attributes, ...rest } = grow('broad', fine)
  const color = attributes.color.array.slice()
  const uv = attributes.uv.array
  for (let i = 0; i < color.length / 3; i++) {
    const cell = Math.floor(uv[i * 2] * COLUMNS) + COLUMNS * Math.floor((1 - uv[i * 2 + 1]) * ROWS)
    if (cell === BARK) color.set([0.36, 0.35, 0.32], i * 3)
    else color.set([color[i * 3] * lr, color[i * 3 + 1] * lg, color[i * 3 + 2] * lb], i * 3)
  }
  return { ...rest, attributes: { ...attributes, color: { array: color, size: 3 } } }
}

/** Beeches on the brow, grown into one dome; the copper beech behind the left wing; and thorns. */
function trees(work: Work) {
  const { to, at, detail } = work
  const random = chance(1066)
  const green: Stand[] = []
  const put = (u: number, v: number, high: number, wide: number, light: number) => green.push(standOf('broad', { at: [u, at(u, v) - 0.1, v], high, wide, turn: random() * 6.3, tint: new Color(light, light, light) }))
  for (let i = 0; i < 9; i++) {
    const [a, r] = [i * 2.4, i ? 5 + Math.sqrt(i) * 3.4 : 0]
    put(CLUMP[0] + Math.cos(a) * r, CLUMP[1] + Math.sin(a) * r * 0.8, (i > 5 ? 18 : 21) + random() * 1.6, 7.4 + random(), 0.92 + random() * 0.18)
  }
  for (let i = 0; i < 7; i++) { // lower ones on the rim, which round the clump off
    const a = i * 0.9 + 0.3
    put(CLUMP[0] + Math.cos(a) * 19, CLUMP[1] + Math.sin(a) * 15, 13.5 + random() * 2, 6.2 + random(), 0.86 + random() * 0.18)
  }
  const copper = standOf('broad', { at: [-13.5, at(-13.5, -19) - 0.1, -19], high: 17, wide: 6.6, turn: 2, tint: new Color(1, 1, 1) })
  const { close } = detail.crowns
  for (const [name, stands, leaf, fine] of [['beech', green, [1.12, 1.18, 0.78], close], ['copper beech', [copper], [0.62, 0.25, 0.58], 2]] as const) {
    const shape = (how: Finesse) => to.shape(`${name} ${how}`, () => beech(how, leaf))
    to.crowd(shape(fine), [...stands], { name: `own trees ${name}`, frame: 'building', finish: 'leaves', casts: true, receives: true, ...(fine !== detail.plain && { afar: { shape: shape(detail.plain), beyond: 650 } }) })
  }
  thorns(work)
}

/** How steep the land is at a spot: metres up for each metre along. */
const steep = (at: Work['at'], u: number, v: number) => Math.hypot(at(u + 6, v) - at(u - 6, v), at(u, v + 6) - at(u, v - 6)) / 12

/** Old thorns, white with may, in groups where the slope is too steep for a plough, and nowhere else. */
function thorns({ plant, at, flowers, whole }: Work) {
  const random = chance(1215)
  const stands: [number, number, number][] = []
  for (let i = 0; i < 900 && stands.length < (whole ? 44 : 22); i++) { // a few places with room round them, and then as birds sow
    const [a, r] = [i * 2.4, 90 + random() * 330]
    const [u, v] = [Math.cos(a) * r, Math.sin(a) * r]
    if (steep(at, u, v) < 0.15 || Math.abs(v - gallopAt(u)) < 16 || Math.hypot(u - CLUMP[0], v - CLUMP[1]) < 40) continue
    if (stands.some(([x, z]) => Math.hypot(x - u, z - v) < 52)) continue
    for (let n = 0; n < 4 + random() * 5; n++) {
      const [x, z] = [u + (random() - 0.5) * 34, v + (random() - 0.5) * 20]
      stands.push([x, z, 2.6 + random() * 2.4])
    }
  }
  plant('olive', stands.map(([u, v, high]) => ({ at: [u, v] as Spot, y: at(u, v) - high * 0.2, high: high * 1.15, wide: high * (0.6 + random() * 0.2), tint: whole ? tone(0.72, 0.98, 0.42, 0.85 + random() * 0.25) : tone(1.3, 1.5, 0.95, 0.9 + random() * 0.2) })), 1)
  if (whole) flowers(stands.flatMap(([u, v, high]) => Array.from({ length: 20 }, () => {
    const [a, t] = [random() * 6.3, random()]
    const r = high * 0.56 * Math.sqrt(1 - (t * 1.5 - 0.6) ** 2 * 0.8)
    return { at: [u + Math.cos(a) * r, v + Math.sin(a) * r] as const, y: at(u, v) + high * (0.3 + t * 0.6), size: 0.6 + random() * 0.5, colour: ['#efece0', '#e4e2d2', '#f2efe6'][Math.floor(t * 2.99)] }
  })))
}

/** Beech woods that hang on the steep face of each ridge, and run out in single trees. */
function hangers({ plant, at, whole, to, detail }: Work) {
  const random = chance(1745)
  const trees: Parameters<Work['plant']>[1][number][] = []
  const near: typeof trees = []
  for (const { at: [a, b], long, broad, turn, woods = [] } of RIDGES) for (const { from, to, deep } of woods) {
    const [c, s, far] = [Math.cos(turn), Math.sin(turn), Math.hypot(a, b)]
    const run = (to - from) * long
    const size = 1 + Math.max(0, far - 450) / 700 // far off a few stand for many
    const many = Math.round(run * deep / (!whole ? (detail.shadows ? 330 : 480) : far < 620 ? 150 : 90) / size ** 2)
    for (let i = 0; i < many; i++) {
      const t = (i + random()) / many
      const x = (from + (to - from) * t) * long
      const y = (broad * 0.52 + (random() - 0.5) * deep * (0.35 + Math.sin(t * Math.PI))) * (b < 0 ? 1 : -1)
      const [u, v] = [a + x * c - y * s, b + x * s + y * c]
      const high = (15 + random() * 6) * size
      ;(far < 620 ? near : trees).push({ at: [u, v], y: at(u, v) - high * 0.3, high, wide: high * (!whole ? 0.78 : far < 620 ? 0.56 : 0.43), tint: tone(1, 1.24, 0.66, 0.85 + random() * 0.55) })
    }
  }
  plant('broad', trees, 0)
  if (!detail.corners) return plant('broad', near, 0)
  // those that are seen through a long lens have leaves that can be told apart
  const shape = to.shape('hanging beech', () => {
    const plant = new Plant()
    leaves(plant, chance(64), [[0, 1.5, 0, 0.72, 0.8], [0.42, 0.9, 0.16, 0.56, 0.6], [-0.4, 1, -0.2, 0.58, 0.62], [0, 0.85, 0.44, 0.5, 0.5]], 44, 0.56, [MANY], '#3a4f1e', '#76903f', 2.3, { inner: 0.8, core: 'block', loose: 0.6, few: true })
    return plant.build(2.3)
  })
  to.crowd(shape, near.map(({ at: [u, v], y = 0, ...tree }) => standOf('broad', { ...tree, at: [u, y, v], turn: random() * 6.3 })), { name: 'own trees hanging', frame: 'building', finish: 'leaves', receives: true, wood: true })
}

/** What gives old turf away, which nobody has ever ploughed: the small green domes that yellow ants have built, in crowds. */
function anthills({ to, at, whole, detail }: Work) {
  if (!whole) return
  const random = chance(77)
  const many = detail.corners ? 20 : 12
  const stands = Array.from({ length: 6 * many }, (_, i) => { // six crowds round the house, on ground that nobody mows
    const [a, r, t] = [Math.floor(i / many) * 1.05 + 0.5, Math.sqrt(random()) * 20, random() * 6.3]
    const [x, z] = [Math.cos(a) * 88 + Math.cos(t) * r * 1.5, Math.sin(a) * 64 - 8 + Math.sin(t) * r]
    const size = 0.35 + random() * 0.4
    return { at: [x, at(x, z) - 0.05, z] as const, turn: random() * 6.3, size: [size, size * (0.5 + random() * 0.3), size] as const, colour: tone(1, 1, 1, 0.8 + random() * 0.4) }
  }).filter(({ at: [u, , v] }) => Math.abs(v - gallopAt(u)) > 6 && !(Math.abs(u) < 60 && v > -24 && v < 72))
  to.crowd(to.shape('anthill', () => new Clay().skin([{ at: [0, 0, 0], wide: 1, high: 1 }, { at: [0, 0.5, 0], wide: 0.86, high: 0.86, colour: '#667a38' }, { at: [0, 0.9, 0], wide: 0.45, high: 0.45, colour: '#7b8a44' }], '#4b6129', 7).build()), stands, { name: 'flowers anthills', frame: 'building', finish: 'skin', receives: true, spare: 'detail' })
}

/** One flock that grazes its way across the hill under the beeches, all much the same way, with lambs beside them; and a few a long way off. */
function flock({ to, at, whole }: Work) {
  const random = chance(88)
  const stands = ([[50, -50, 44, 0.9], [-112, -84, 30, -0.5], [170, -190, 22, 2]] as const).slice(0, whole ? 3 : 1).flatMap(([u, v, many, way]) => Array.from({ length: whole ? many : 9 }, (_, i) => {
    const [a, r] = [random() * 6.3, random() ** 0.7 * 13]
    const [x, z] = [u + Math.cos(a) * r * 1.7, v + Math.sin(a) * r * 0.8]
    return { at: [x, at(x, z), z] as const, turn: way + (random() - 0.5) * 1.5, size: i % 3 === 2 ? 0.5 + random() * 0.1 : 0.95 + random() * 0.2, colour: new Color('#ffffff') }
  }))
  to.crowd(to.shape('sheep', sheep), stands, { name: 'sheep', frame: 'building', finish: 'skin', casts: true, spare: 'detail' })
}

/** One small farm a long way off, of flint and brick, under tiles. It is made up as everything here is. */
function farm(k: House, { at }: Work) {
  k.group = 'own farm'
  const barn = (u: number, v: number, wide: number, deep: number, eaves: number, ridge: number, walls: string, roof: string) => {
    const y = at(u, v)
    const [a, b, c, d] = [u - wide / 2, u + wide / 2, v - deep / 2, v + deep / 2]
    k.box('harl', [a, y - 3, c], [b, y + eaves, d], walls)
    k.quad('pantile', [a - 0.4, y + eaves - 0.2, d + 0.4], [b + 0.4, y + eaves - 0.2, d + 0.4], [b + 0.4, y + ridge, v], [a - 0.4, y + ridge, v], roof)
    k.quad('pantile', [b + 0.4, y + eaves - 0.2, c - 0.4], [a - 0.4, y + eaves - 0.2, c - 0.4], [a - 0.4, y + ridge, v], [b + 0.4, y + ridge, v], roof)
    k.tri('harl', [b, y + eaves, d], [b, y + eaves, c], [b, y + ridge, v], walls)
    k.tri('harl', [a, y + eaves, c], [a, y + eaves, d], [a, y + ridge, v], walls)
  }
  barn(-372, -352, 15, 8, 5.4, 9.4, '#9a9488', '#6f4838')
  barn(-350, -340, 24, 10, 4.4, 9.6, '#8f8a7e', '#684436')
  barn(-356, -364, 18, 8, 3.4, 7, '#a06a55', '#6c4637')
}

/** Mist in the hollow before the gallop, in the fold where the horses come from. */
function mist({ to, at }: Work) {
  const [position, across]: number[][] = [[], []]
  const bank = (u: number, v: number, long: number, turn: number, high: number, sheets: number, apart: number) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    for (let n = 0; n < sheets; n++) for (let i = 0; i < 6; i++) {
      const corner = (t: number, h: number) => {
        const [x, z] = [u + c * (t - 0.5) * long - s * n * apart, v + s * (t - 0.5) * long + c * n * apart]
        position.push(x, at(x, z) - 1 + h * high, z)
        across.push(t * 2 - 1, h)
      }
      const [p, q] = [i / 6, (i + 1) / 6]
      for (const [t, h] of [[p, 0], [q, 0], [q, 1], [p, 0], [q, 1], [p, 1]]) corner(t, h)
    }
  }
  bank(10, 104, 300, 0, 7, 4, 13)
  bank(-175, 10, 190, 0.5, 9, 4, -16)
  // and behind the house, in each hollow between one ridge and the next
  bank(20, -172, 520, 0.05, 17, 5, -17)
  bank(-60, -560, 1100, 0.05, 44, 3, -40)
  bank(-60, -1230, 2400, 0.03, 80, 2, -90)
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'mist', frame: 'building', finish: 'jet' })
}

export function downs(k: House, work: Work) {
  const { detail } = work
  const every = detail.garden === 'whole' ? 1 : 2
  // closer lines along the bank and the gallop, where the land bends most
  const lines = (...parts: [from: number, to: number, pieces: number][]) => [...parts.flatMap(([from, to, pieces]) => Array.from({ length: pieces / every }, (_, i) => from + (to - from) * i * every / pieces)), parts[parts.length - 1][1]]
  const [us, vs] = [lines([-92, -52, 14], [-52, 40, 44], [40, 98, 14]), lines([-66, -24, 10], [-24, 31, 12], [31, 50, 18], [50, 92, 12])]
  drape(work, 'turf', 'turf', [us.length - 1, vs.length - 1], (s, t) => {
    const [u, v] = [us[Math.round(s * (us.length - 1))], vs[Math.round(t * (vs.length - 1))]]
    // the cloth has fewer points than the land, and would dip under it where that bends most: on the bank left of the lawn, and for small screens beside the gallop
    const bank = 0.36 * smooth(-26, -33, u) * smooth(2, 10, v) * smooth(40, 32, v)
    const lift = 0.065 + Math.max(bank, every > 1 ? 0.42 * smooth(24, 32, Math.abs(u)) * smooth(22, 30, v) : 0) * smooth(2.6, 4.5, Math.abs(v - gallopAt(u)))
    return { u, v, lift, there: smooth(0, 30, Math.min(u + 92, 98 - u)) * smooth(0, 25, Math.min(v + 66, 92 - v)) }
  }, '#ffffff', 0.065, every * 3)
  trees(work)
  hangers(work)
  anthills(work)
  flock(work)
  farm(k, work)
  mist(work)
}
