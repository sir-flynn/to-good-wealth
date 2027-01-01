import { Color, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import { arc } from '../../kit/building/Kit'
import { Plant } from '../../kit/plants/Plant'
import { LOOSE, OVAL } from '../../kit/plants/leafSheet'
import { chance, type Random } from '../../kit/random'
import { shapeOf, type Shape, values } from '../../kit/shape'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import { Clay } from './clay'
import { BAY, RANGE, SUNROOM, WING } from './measures'

// What climbs on the house: an old wistaria trained along the walls between the two floors, in flower, and roses at the corners. Each is a
// few stems, and leaves and flowers strewn along them.

/** A stem as it runs over the walls, and how far to either side its leaves reach at each of its points. */
type Bough = readonly { at: Point; out: readonly [u: number, v: number]; reach: number }[]

/** A few leaves on a twig, a unit across. */
function sprig(): Shape {
  const [plant, random] = [new Plant(), chance(61)]
  const [dark, light] = [new Color('#3c5a26'), new Color('#93ab52')]
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4
    const at = new Vector3(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.05 + random() * 0.2)
    plant.spray(at, new Vector3((random() - 0.5) * 1.1, 0.35 + random() * 0.5, 1), new Vector3(at.x * 0.5, 0.45, 0.8), 0.62, 0.62, random() * 6.3, i % 2 ? LOOSE : OVAL, dark.clone().lerp(light, 0.2 + random() * 0.7))
  }
  return plant.build(1)
}

/** A bunch of small petals about an axis: a raceme that hangs, its tip still in bud, or a rose full of them. */
function petals(many: number, place: (t: number, a: number) => readonly [Point, number], from: string, to: string): Shape {
  const random = chance(many * 7)
  const [position, normal, color]: number[][] = [[], [], []]
  const [a0, b0] = [new Color(from), new Color(to)]
  for (let i = 0; i < many; i++) {
    const t = (i + 0.5) / many
    const a = i * 2.4
    const [[x, y, z], size] = place(t, a)
    const tone = a0.clone().lerp(b0, t).multiplyScalar(0.8 + random() * 0.4)
    const turn = random() * 6.3
    for (const n of [0, 1, 2]) {
      const b = turn + n * 2.094
      const [p, q] = [Math.cos(b) * size, Math.sin(b) * size]
      position.push(x - Math.sin(a) * p, y + q, z + Math.cos(a) * p)
      normal.push(Math.cos(a), 0.5, Math.sin(a))
      color.push(tone.r, tone.g, tone.b)
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}
const raceme = () => petals(34, (t, a) => {
  const r = 0.2 * Math.sin(Math.min(1, t * 4 + 0.25) * 1.57) * (1 - t * 0.82)
  return [[Math.cos(a) * r, -t, Math.sin(a) * r], 0.15 * (1 - t * 0.55)]
}, '#c9b4e6', '#7a5aa6')
const rose = () => petals(13, (t, a) => {
  const r = 0.34 * Math.sqrt(t)
  return [[Math.cos(a) * r, Math.sin(a) * r, 0.3 - t * 0.3], 0.34]
}, '#ffcfc2', '#e8607a')

/** So many spots strewn along a bough: where, which way is out, and how far up the bough. */
function strewn(random: Random, bough: Bough, many: number) {
  const runs = bough.slice(1).map(({ at }, i) => Math.hypot(...at.map((value, n) => value - bough[i].at[n])) * (bough[i].reach + bough[i + 1].reach))
  const all = runs.reduce((sum, run) => sum + run, 0)
  return Array.from({ length: many }, (_, i) => {
    let left = (i + random()) / many * all
    let n = 0
    while (n < runs.length - 1 && left > runs[n]) left -= runs[n++]
    const [p, q, t] = [bough[n], bough[n + 1], Math.min(1, left / runs[n])]
    const [du, dv] = p.out
    const reach = p.reach + (q.reach - p.reach) * t
    const wild = (random() + random() - 1) * reach
    const level = Math.abs(q.at[1] - p.at[1]) < Math.hypot(q.at[0] - p.at[0], q.at[2] - p.at[2])
    const [x, y, z] = [0, 1, 2].map((k) => p.at[k] + (q.at[k] - p.at[k]) * t)
    return { at: [x + (level ? 0 : -dv * wild), y + (level ? wild : (random() - 0.5) * 0.2), z + (level ? 0 : du * wild)] as Point, out: p.out, wild: wild / reach }
  })
}

const SOUTH = [0, 1] as const
const bayRing = (side: number) => arc([side * WING.middle, WING.front], BAY.radius + 0.06, side * BAY.sweep * -1, side * BAY.sweep, BAY.faces).map(([u, v], i): Bough[number] => {
  const a = side * BAY.sweep * (i / BAY.faces * 2 - 1)
  return { at: [u, 3.3 + 0.1 * Math.sin(i * 2), v], out: [Math.sin(a), Math.cos(a)], reach: 0.3 - 0.02 * i }
})
/** The wistaria's stem stands beside the garden doors, and its arms go both ways under the upper windows. */
const WISTARIA: readonly Bough[] = [
  [{ at: [-2.72, 0.2, RANGE.front + 0.1], out: SOUTH, reach: 0.06 }, { at: [-2.66, 1.3, RANGE.front + 0.1], out: SOUTH, reach: 0.1 }, { at: [-2.74, 2.5, RANGE.front + 0.08], out: SOUTH, reach: 0.24 }, { at: [-2.5, 3.3, RANGE.front + 0.07], out: SOUTH, reach: 0.34 }, { at: [0, 3.14, RANGE.front + 0.07], out: SOUTH, reach: 0.22 }, { at: [1.9, 3.3, RANGE.front + 0.07], out: SOUTH, reach: 0.34 }, { at: [2.85, 3.5, RANGE.front + 0.07], out: SOUTH, reach: 0.34 }, { at: [2.84, 4.6, RANGE.front + 0.07], out: SOUTH, reach: 0.18 }, { at: [2.7, 5.8, RANGE.front + 0.07], out: SOUTH, reach: 0.24 }, { at: [1.2, 5.92, RANGE.front + 0.07], out: SOUTH, reach: 0.2 }],
  [{ at: [-2.93, 3.2, RANGE.front + 0.2], out: [1, 0], reach: 0.34 }, { at: [-2.93, 3.35, WING.front], out: [1, 0], reach: 0.34 }],
  [{ at: [-2.95, 3.3, WING.front + 0.07], out: SOUTH, reach: 0.36 }, { at: [-3.95, 3.25, WING.front + 0.07], out: SOUTH, reach: 0.34 }],
  bayRing(-1).reverse(),
]
/** Roses: at the outer corners of both wings, over the corner of the sun room, and round the front door on the other side. */
const ROSES: readonly Bough[] = [
  [[-8.7, 0.2, 0.12], [-8.62, 1.6, 0.4], [-8.8, 3.2, 0.42], [-8.6, 4.8, 0.44], [-8.9, 5.7, 0.28]].map(([u, y, reach]) => ({ at: [u, y, WING.front + 0.07], out: SOUTH, reach })),
  [[8.8, 0.2, 0.1], [8.7, 1.5, 0.28], [8.66, 3, 0.4], [8.5, 4.5, 0.38], [8.66, 5.5, 0.2]].map(([u, y, reach]) => ({ at: [u, y, WING.front + 0.07], out: SOUTH, reach })),
  [[3.5, 0.2, 0.1], [3.45, 1.6, 0.26], [3.6, 3.1, 0.34], [3.4, 4.6, 0.34], [3.5, 5.5, 0.2]].map(([u, y, reach]) => ({ at: [u, y, WING.front + 0.07], out: SOUTH, reach })),
  // on the kitchen garden's wall, where it looks at the lawn
  [[2, 0.15, 0.1], [2.2, 1, 0.3], [3.6, 1.5, 0.3], [5.6, 1.35, 0.34], [7.2, 1.8, 0.2]].map(([v, y, reach]) => ({ at: [-18.96, y, v], out: [1, 0], reach })),
  [[13.8, 0.15, 0.1], [13.6, 1.2, 0.34], [12.6, 1.8, 0.2]].map(([v, y, reach]) => ({ at: [-18.96, y, v], out: [1, 0], reach })),
  // over the shoulder of the great chimney, and along the right bay between its floors
  [[-9.5, 0.3, 0.1], [-9.7, 1.8, 0.3], [-9.55, 3, 0.34], [-9.8, 4.4, 0.2]].map(([u, y, reach]) => ({ at: [u, y, 1.12 - Math.max(0, Math.min(0.7, (y - 2.7) * 0.78))], out: SOUTH, reach })),
  bayRing(1).slice(3).reverse().map((each, i) => ({ ...each, reach: 0.3 - i * 0.07 })),
  [[SUNROOM.from + 0.3, 2.9, 0.14], [10.4, 3.05, 0.24], [11.6, 3, 0.16]].map(([u, y, reach]) => ({ at: [u, y, SUNROOM.front + 0.2], out: SOUTH, reach })),
  [[8.8, 0.2, 0.12], [8.5, 1.5, 0.34], [8.7, 2.9, 0.4], [7.6, 3.3, 0.3], [6, 3.25, 0.22]].map(([u, y, reach]) => ({ at: [u, y, WING.back - 0.07], out: [0, -1], reach })),
  [[0.55, 0.2, 0.08], [0.45, 1.6, 0.16], [0.5, 2.9, 0.24], [0, 3.7, 0.28], [-1, 3.95, 0.26], [-2.1, 3.65, 0.28], [-2.6, 2.8, 0.2], [-2.75, 1.9, 0.1]].map(([u, y, reach]) => ({ at: [u, y, RANGE.back - 0.1 - (y > 2 ? 0.34 * (1 - Math.min(1, Math.abs(u + 1) / 1.6)) : 0)], out: [0, -1], reach })),
]

export function climbers({ to, detail, whole }: Work) {
  const random = chance(1911)
  const share = whole ? 1 : detail.shadows ? 0.42 : 0.17
  const big = whole ? 1 : detail.shadows ? 1.4 : 1.9
  const wood = new Clay()
  const [leaves, blue, pink]: Stand[][] = [[], [], []]
  const facing = ([u, v]: readonly [number, number]) => Math.atan2(u, v)
  const long = (bough: Bough) => bough.slice(1).reduce((sum, { at, reach }, i) => sum + Math.hypot(...at.map((value, n) => value - bough[i].at[n])) * (0.35 + reach * 2), 0)
  for (const [boughs, old] of [[WISTARIA, true], [ROSES, false]] as const) for (const bough of boughs) {
    const thick = old ? 0.085 : 0.032
    bough.slice(1).forEach(({ at }, i) => wood.limbOf(bough[i].at, at, thick / (1 + i * 0.35), thick / (1.35 + i * 0.35), '#6b5b49', whole ? 6 : 3))
    const size = long(bough)
    for (const { at: [u, y, v], out } of strewn(random, bough, Math.round(size * (old ? 15 : 17) * share))) {
      const off = 0.02 + random() * 0.14
      const light = 0.8 + random() * 0.4
      leaves.push({ at: [u + out[0] * off, y, v + out[1] * off], turn: facing(out) + (random() - 0.5) * 0.7, size: (0.3 + random() * 0.17) * big, colour: old ? new Color(1.12 * light, 1.14 * light, 0.8 * light) : new Color(0.72 * light, 0.95 * light, 0.8 * light) })
    }
    for (const { at: [u, y, v], out, wild } of strewn(random, bough, Math.round(size * (old ? 15 : 13) * share))) {
      const off = 0.13 + random() * 0.13
      const light = 0.85 + random() * 0.3
      const at = [u + out[0] * off, y - (old ? 0.05 + Math.max(0, wild) * 0.1 : 0), v + out[1] * off] as const
      if (old) blue.push({ at, turn: random() * 6.3, size: (0.3 + random() * 0.16) * Math.min(1.35, big), colour: new Color(light, light, light) })
      else pink.push({ at, turn: facing(out) + (random() - 0.5) * 0.8, size: (0.13 + random() * 0.07) * big, colour: new Color(light, light * (0.9 + random() * 0.2), light) })
    }
  }
  const about = { frame: 'building', receives: true } as const
  to.add(wood.build(), { ...about, name: 'own stems', finish: 'skin', casts: true })
  to.crowd(to.shape('sprig', sprig), leaves, { ...about, name: 'own climbers', finish: 'leaves', casts: true })
  to.crowd(to.shape('raceme', raceme), blue, { ...about, name: 'own wistaria', finish: 'blades' })
  to.crowd(to.shape('rose', rose), pink, { ...about, name: 'own roses', finish: 'blades' })
}
