import { Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { wall } from '../../kit/building/Walls'
import { leaves, type Lobe } from '../../kit/plants/crowns'
import { MANY, SPRAY } from '../../kit/plants/leafSheet'
import { Plant } from '../../kit/plants/Plant'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Stand } from '../../kit/parts'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { put } from './house'
import { BASIN, BED, GOLDEN, LAWN, POOL, ROOF, SIDES, STEPS, TERRACES, WALL } from './measures'

// The ground about the house: the terrace and its loungers, the lawn with the old olive, the walls and steps that go down the slope, and
// what is planted there.

const [PAVING, SAND, COPING, GRAVEL, SOIL, GRASS] = ['#d3cabb', '#bb9c78', '#cfc4b0', '#cbbfa8', '#5d4a39', '#5f7a3a']
/** Where the gravel at the left end of the house has a bed of its own, and the two tubs on the terrace. */
const YARD = { u: [-18.3, -14.9], v: [-8.6, -3.4] } as const
const TUBS = [[12.9, 0.6], [-10.4, 0.5]] as const
type Span = readonly [from: number, to: number]
const WARM = '#ffc288'

/** A wall of rough stone under a pale coping, from one spot to another, facing to the left of the way. */
function stoneWall(k: Kit, a: Spot, b: Spot, low: number, high: number, thick = 0.45) {
  const W = wall(a, b)
  k.block('stone', W, 0, W.length, low, high - 0.08, -thick, 0, SAND, 'bt')
  k.block('slabs', W, -0.03, W.length + 0.03, high - 0.08, high, -thick - 0.04, 0.05, COPING)
}

/** A lounger with its back raised, its foot towards the water. */
function lounger(k: Kit, u: number, v: number) {
  const [w, FRAME, CREAM] = [0.72, '#8a6a4c', '#ece4d2']
  for (const side of [u, u + w - 0.06]) put(k, 'boards', [side, side + 0.06], [0.24, 0.31], [v, v + 2], FRAME)
  for (const at of [v + 0.25, v + 1.75]) for (const side of [u + 0.01, u + w - 0.07]) put(k, 'boards', [side, side + 0.06], [0, 0.24], [at, at + 0.06], FRAME)
  put(k, 'cloth', [u + 0.03, u + w - 0.03], [0.3, 0.42], [v + 0.72, v + 2], CREAM)
  // the back: a slab that leans
  const [y0, y1, v0, v1, t] = [0.32, 0.84, v + 0.74, v + 0.1, 0.11]
  const [l, r] = [u + 0.03, u + w - 0.03]
  k.quad('cloth', [l, y0 + t, v0 + 0.04], [r, y0 + t, v0 + 0.04], [r, y1 + t * 0.6, v1 + 0.08], [l, y1 + t * 0.6, v1 + 0.08], CREAM)
  k.quad('boards', [r, y0, v0 - 0.02], [l, y0, v0 - 0.02], [l, y1, v1], [r, y1, v1], FRAME)
  k.quad('cloth', [l, y1, v1], [l, y0, v0], [l, y0 + t, v0 + 0.04], [l, y1 + t * 0.6, v1 + 0.08], '#d9d0bd')
  k.quad('cloth', [r, y0, v0], [r, y1, v1], [r, y1 + t * 0.6, v1 + 0.08], [r, y0 + t, v0 + 0.04], '#d9d0bd')
  k.quad('cloth', [r, y1, v1], [l, y1, v1], [l, y1 + t * 0.6, v1 + 0.08], [r, y1 + t * 0.6, v1 + 0.08], '#d9d0bd')
  put(k, 'cloth', [u + 0.14, u + w - 0.14], [0.84, 0.97], [v + 0.16, v + 0.4], '#c9ab82')
}

/** Steps down, each a slab of pale stone between two low walls. */
function steps(k: Kit, [u0, u1]: Span, [v0, v1]: Span, from: number, to: number) {
  const n = Math.round((from - to) / 0.165)
  for (let i = 0; i < n; i++) {
    const [a, b] = [v0 + (v1 - v0) * i / n, v0 + (v1 - v0) * (i + 1) / n]
    const y = from + (to - from) * (i + 1) / n
    put(k, 'slabs', [u0, u1], [y - 0.5, y], [a - 0.02, b + 0.03], '#cfc4b0', 'b')
  }
}

/** The floor of a terrace whose front bows out, and its walls. */
function terrace(k: Kit, { y, v: [near, far], bow }: (typeof TERRACES)[number], foot: number) {
  const [l, r] = SIDES
  const N = 12
  const edge = Array.from({ length: N + 1 }, (_, i): Spot => {
    const t = i / N * 2 - 1
    return [l + (r - l) * i / N, far + bow * (1 - t * t)]
  })
  k.cap('sedum', [[l, near - 0.4], [r, near - 0.4], ...edge.toReversed()], y, '#666b42') // thyme and sedum cover the earth
  for (let i = N; i > 0; i--) stoneWall(k, edge[i], edge[i - 1], foot, y + 0.2)
  stoneWall(k, [r, near - 0.4], [r, far], foot, y + 0.2)
  stoneWall(k, [l, far], [l, near - 0.4], foot, y + 0.2)
}
/** How far the front of a terrace lies at so much to the side. */
export const frontAt = ({ v: [, far], bow }: (typeof TERRACES)[number], u: number) => far + bow * (1 - ((u - 1) / 25) ** 2)

/** Low lamps beside the paths: a bronze post with a lit cap that looks down. */
const PATH_LAMPS: Point[] = [
  ...[-9, -4, 1, 6, 11, 16].map((u): Point => [u, TERRACES[0].y, 15.6]), ...[-20.2, -15.5].map((u): Point => [u, TERRACES[0].y, 14]), ...[-12, -5, 2, 9, 16].map((u): Point => [u, TERRACES[1].y, 21.6]),
  [-20, 0, -1], [-20, 0, -6], [-14.4, 0, -6], [-15.2, 0, 0.8], [16.6, 0, 0.6], ...[-8, 2, 12].map((u): Point => [u, TERRACES[2].y, 28]),
]
export function gardenLight(baker: Baker) {
  for (const [u, y, v] of PATH_LAMPS) baker.lamp({ from: [u, y + 0.62, v], colour: WARM, power: 0.95, soft: 0.22, low: [u - 4, y - 0.4, v - 4], high: [u + 4, y + 2.4, v + 4] })
  // the basin throws its light on its rim and on the wall behind the first terrace
  baker.lamp({ from: [POOL.u[0], BASIN.y + 0.2, 12.2], to: [POOL.u[1], BASIN.y + 0.2, 12.2], colour: '#4fd0d8', power: 3.4, soft: 0.5, low: [POOL.u[0] - 1, BASIN.y - 0.8, 10.9], high: [POOL.u[1] + 1, 0, 15] })
  // and along the foot of each wall below, lamps that graze the stone
  TERRACES.forEach((each, i) => {
    const y = (TERRACES[i + 1]?.y ?? each.y - 2.2) + 0.1
    for (const u of [-20, -13.5, -7, -0.5, 6, 12.5, 19]) { const v = frontAt(each, u) + 0.45; baker.lamp({ from: [u, y, v], colour: WARM, power: 0.8, soft: 0.25, low: [u - 4, y - 0.3, v - 0.9], high: [u + 4, each.y + 0.3, v + 1.5] }) }
  })
  for (const [u, v] of [[-13, 11.6], [17.7, 11.6]] as const) baker.lamp({ from: [u, TERRACES[0].y + 0.1, v], colour: WARM, power: 1.3, soft: 0.3, low: [u - 3.2, TERRACES[0].y - 0.3, 10.9], high: [u + 3.2, 0.3, 13] })
  // lamps in the ground that shine up the garden walls and the olive
  for (const u of [-22, -18.6, 17.2]) baker.lamp({ from: [u, 0.2, WALL.v + 0.9], colour: WARM, power: 2.6, soft: 0.5, low: [u - 4, -0.2, WALL.v - 0.2], high: [u + 4, 5, WALL.v + 4] })
  baker.lamp({ from: [-13.2, 0.35, 8], colour: WARM, power: 1.6, soft: 0.4, low: [LAWN.u[0], -0.1, LAWN.v[0]], high: [LAWN.u[1], 1, LAWN.v[1]] })
}

export function garden({ k }: Baker) {
  k.group = 'own garden'
  const [l, r] = SIDES
  // the terrace of pale stone, gravel at both ends of it, and the lawn
  put(k, 'slabs', [-11.4, 15.9], [-0.3, 0], [-5, 1.48], PAVING, 'b')
  put(k, 'slabs', [-11.4, 15.9], [-0.3, -0.005], [-13, -5], PAVING, 'b')
  put(k, 'gravel', [l, -11.4], [-0.3, -0.02], [WALL.v, 1.5], GRAVEL, 'b')
  put(k, 'gravel', [15.9, r], [-0.3, -0.02], [-2.6, 1.5], GRAVEL, 'b')
  // these two end inside their walls, or their sides would show through the stone
  put(k, 'turf', [LAWN.u[0] + 0.1, LAWN.u[1]], [-0.3, 0], [LAWN.v[0] - 0.02, LAWN.v[1]], GRASS, 'b')
  put(k, 'sedum', [BED.u[0], BED.u[1] - 0.1], [-0.4, -0.04], BED.v, '#666b42', 'b')
  // a bed in the gravel beside the house
  put(k, 'slabs', YARD.u, [-0.05, 0.22], YARD.v, COPING, 'b')
  put(k, 'sedum', [YARD.u[0] + 0.14, YARD.u[1] - 0.14], [0.1, 0.235], [YARD.v[0] + 0.14, YARD.v[1] - 0.14], '#666b42', 'b')
  const low = TERRACES[0].y - 0.8
  stoneWall(k, [LAWN.u[1] + 0.02, LAWN.v[1] + 0.25], [LAWN.u[0], LAWN.v[1] + 0.25], low, 0.14)
  stoneWall(k, [LAWN.u[0], LAWN.v[1] + 0.25], [LAWN.u[0], LAWN.v[0]], low, 0.14)
  stoneWall(k, [BED.u[1], BED.v[1] + 0.25], [BED.u[0], BED.v[1] + 0.25], low, 0.14)
  stoneWall(k, [BED.u[1], 1.5], [BED.u[1], BED.v[1] + 0.25], low, 0.14)
  stoneWall(k, [r, 1.5], [BED.u[1], 1.5], low, 0.4)
  stoneWall(k, [STEPS[0], 1.6], [l, 1.6], low, 0.4)
  for (const u of [-5.7, -3.5, -1.3, 0.9]) lounger(k, u, -1.05)
  for (const u of [-4.55, 0.05]) { // a low table between two of them, with a folded towel
    k.lathe('slabs', u, -0.1, [[0.2, 0], [0.24, 0.02], [0.24, 0.36], [0, 0.38]], '#cabfaa', 12)
    put(k, 'cloth', [u - 0.13, u + 0.13], [0.38, 0.45], [-0.2, 0], '#3f8f9c')
  }
  for (const [u, v] of TUBS) k.lathe('tiles', u, v, [[0.3, 0], [0.44, 0.1], [0.5, 0.62], [0.46, 0.7], [0.4, 0.7], [0.38, 0.6], [0, 0.6]], '#4a4743', 16)

  // down the slope
  TERRACES.forEach((each, i) => terrace(k, each, (TERRACES[i + 1]?.y ?? each.y - 2.6) - 0.5))
  steps(k, STEPS, [1.5, 11], 0, TERRACES[0].y)
  for (const u of [STEPS[0] - 0.3, STEPS[1]]) { // the low walls beside them fall with them
    const at = (v: number) => TERRACES[0].y * (v - 1.5) / 9.5 + 0.28
    for (const [a, b] of [[1.5, 11]]) {
      k.quad('stone', [u + 0.3, at(b) - 1.6, b], [u + 0.3, at(a) - 1.6, a], [u + 0.3, at(a), a], [u + 0.3, at(b), b], SAND)
      k.quad('stone', [u, at(a) - 1.6, a], [u, at(b) - 1.6, b], [u, at(b), b], [u, at(a), a], SAND)
      k.quad('slabs', [u, at(b), b], [u + 0.3, at(b), b], [u + 0.3, at(a), a], [u, at(a), a], COPING)
      k.quad('stone', [u, at(b) - 1.6, b], [u + 0.3, at(b) - 1.6, b], [u + 0.3, at(b), b], [u, at(b), b], SAND)
    }
  }
  // paths of white gravel along the terraces, and steps from one to the next
  const path = (y: number, u: Span, v: number, wide: number) => k.quad('gravel', [u[0], y + 0.03, v + wide], [u[1], y + 0.03, v + wide], [u[1], y + 0.03, v], [u[0], y + 0.03, v], '#ddd4c2')
  path(TERRACES[0].y, [STEPS[0] - 1, SIDES[1] - 0.1], 13.2, 2)
  path(TERRACES[1].y, [-18.4, SIDES[1] - 0.1], 20, 1.5)
  path(TERRACES[2].y, [SIDES[0] + 0.1, SIDES[1] - 0.1], 26.3, 1.5)
  steps(k, [-18.4, -16], [15.2, 20.6], TERRACES[0].y, TERRACES[1].y)
  steps(k, [19, 21.4], [21.5, 26.5], TERRACES[1].y, TERRACES[2].y)
  for (const [u, y, v] of PATH_LAMPS) {
    put(k, 'bronze', [u - 0.05, u + 0.05], [y, y + 0.6], [v - 0.05, v + 0.05], '#3a322b')
    put(k, 'lamp', [u - 0.09, u + 0.09], [y + 0.6, y + 0.64], [v - 0.09, v + 0.09], '#ffd9a8')
    put(k, 'bronze', [u - 0.12, u + 0.12], [y + 0.64, y + 0.68], [v - 0.12, v + 0.12], '#3a322b')
  }

  // the hill is held by a wall behind the house, which steps back for the court
  stoneWall(k, [13.4, WALL.v], [l - 6, WALL.v], -1, WALL.high, 0.6)
  stoneWall(k, [13.4, WALL.v - 2.6], [13.4, WALL.v], -1, WALL.high, 0.6)
  stoneWall(k, [33, WALL.v - 2.6], [13.4, WALL.v - 2.6], -1, WALL.high, 0.6)
  k.cap('soil', [[l - 6, WALL.v - 5], [33, WALL.v - 5.6], [33, WALL.v - 2.8], [13.2, WALL.v - 2.8], [13.2, WALL.v - 0.3], [l - 6, WALL.v - 0.3]], WALL.high - 0.12, SOIL)
  // a lamp at the foot of it, every few metres
  for (const u of [-22, -18.6]) put(k, 'lamp', [u - 0.1, u + 0.1], [-0.02, 0.05], [WALL.v + 0.6, WALL.v + 0.75], '#ffd9a8')
}

/** Rosettes of thick pointed leaves: agaves, as one shape that is set down many times. */
function agave(fine: boolean) {
  const random = chance(77)
  const [position, normal, color]: number[][] = [[], [], []]
  const [dark, pale] = [new Color('#4d6a60'), new Color('#9fb5a0')]
  const n = fine ? 26 : 13
  for (let i = 0; i < n; i++) {
    const [a, t] = [i * GOLDEN, i / n]
    const [long, rise] = [0.95 - t * 0.35, 0.28 + t * 1.15 + random() * 0.1]
    const [c, s] = [Math.cos(a), Math.sin(a)]
    /** The middle, left and right of the leaf, so far along it: it bends down a little at its end, and is hollow like a gutter. */
    const at = (way: number, side: number): Point => {
      const out = Math.cos(rise) * long * way + 0.04
      const up = Math.sin(rise) * long * way - (1 - t) * 0.16 * way * way + Math.abs(side) * 0.05
      const w = side * (0.05 + 0.075 * Math.sin(Math.min(1, way * 1.35) * Math.PI)) * (1 - way * 0.9) * (fine ? 1.15 : 1.7)
      return [c * out - s * w, Math.max(0.01, up), s * out + c * w]
    }
    for (const [from, to] of fine ? [[0, 0.5], [0.5, 1]] : [[0, 1]]) for (const side of [-1, 1]) {
      const corners = [[from, 0], [from, side], [to, side], [from, 0], [to, side], [to, 0]] as const
      for (const [way, which] of corners) {
        position.push(...at(way, which))
        normal.push(c * 0.35 - s * which * 0.5, 0.8, s * 0.35 + c * which * 0.5)
        color.push(...dark.clone().lerp(pale, 0.15 + way * 0.45 + Math.abs(which) * 0.3).toArray())
      }
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** An old cypress, clothed evenly from the ground to its tip: those of the kit draw in between their lobes, and six in a row show it. */
function column(fine: boolean) {
  const plant = new Plant()
  const tall = 11
  const lobes: Lobe[] = [[0, 1.5, 0, 0.82, 1.5], [0.03, 2.9, 0.02, 0.96, 1.9], [-0.03, 4.5, 0, 0.98, 2.1], [0.02, 6.2, -0.03, 0.88, 2.1], [0, 7.8, 0.02, 0.68, 1.9], [0, 9.4, 0, 0.42, 1.6]]
  leaves(plant, chance(12), lobes, fine ? 620 : 110, fine ? 0.5 : 0.92, [SPRAY], '#2b3c20', '#667f45', tall, { inner: 0.86, core: 1, loose: 0.6, rough: 0.14 })
  return plant.build(tall)
}

/** Rosemary: a loose mound with upright sprigs of uneven height, pale at their tips. */
function rosemary(fine: boolean) {
  const plant = new Plant()
  const random = chance(61)
  const lobes: Lobe[] = [[0, 0.34, 0, 0.66, 0.36], [0.42, 0.28, 0.16, 0.44, 0.28], [-0.4, 0.3, -0.16, 0.46, 0.3]]
  for (let i = 0; i < (fine ? 11 : 3); i++) { const [a, r] = [i * GOLDEN, 0.18 + 0.5 * Math.sqrt(random())]; lobes.push([Math.cos(a) * r, 0.5 + random() * 0.24 - r * 0.2, Math.sin(a) * r, 0.14 + random() * 0.06, 0.24 + random() * 0.14]) }
  leaves(plant, random, lobes, fine ? 150 : 26, fine ? 0.3 : 0.56, fine ? [SPRAY] : [MANY], '#33412a', '#74834f', 1, { inner: 0.72, core: fine ? 0 : 'block', loose: 0.9, rough: 0.3, tip: '#a3aa76' })
  return plant.build(1)
}

export function planting(work: Work) {
  const { to, plant, flowers, whole, detail, at } = work
  const random = chance(882)
  const few = detail.garden === 'whole' ? 1 : detail.shadows ? 0.62 : 0.45
  const [first, second, third] = TERRACES
  const between = (from: number, far: number) => from + random() * (far - from)

  // the old olive by the pool, a small one on the roof, and others on the terraces
  plant('olive', [{ at: [-13.3, 6], y: -0.05, high: 7.5, wide: 3.1, turn: 2.2 }], 3)
  plant('olive', [{ at: [10.2, -8.4], y: ROOF, high: 3.4, wide: 1.7, turn: 1 }], detail.garden === 'whole' ? 3 : 2)
  plant('olive', [{ at: [-22, -16], y: 4, high: 5.4 }, { at: [-15.5, -15.6], y: 4, high: 4.6 }, { at: [7.5, -15.6], y: 4, high: 5 }, { at: [17, -17.2], y: 4, high: 5.2 }, { at: [20, 16.8], y: first.y, high: 4.6 }, { at: [-12.6, 22.8], y: second.y, high: 4.8 }, { at: [13.4, 29], y: third.y, high: 5.2 }, { at: [-3, 29.4], y: third.y, high: 4.4 }], 2)
  const row = [[-22.3, -11], [-22.5, -7.6], [-22.3, -4.1], [-22.5, -0.6], [-22.4, 3.6], [-22.5, 7.4]] as const
  to.crowd(to.shape(`column ${whole}`, () => column(whole)), row.map(([u, v], i) => {
    const wide = 1.2 + i % 3 * 0.1
    return { at: [u, v < 1 ? -0.1 : at(u, v) - 0.1, v], turn: i * 1.9, size: [wide, [11.4, 10.2, 12, 10.6, 11.6, 9.4][i], wide], colour: new Color(1, 1, 0.94) }
  }), { name: 'own trees column', frame: 'building', finish: 'leaves', casts: true, receives: true })
  const oak = (light: number) => new Color(0.95 * light, 1.05 * light, 0.95 * light)
  plant('broad', [{ at: [24.6, 5.4], high: 9.4, wide: 4.6, tint: oak(1) }], 3)
  plant('broad', [{ at: [-31, -3], high: 8.8, wide: 4.5, tint: oak(0.94) }, { at: [30, 19], high: 8.2, wide: 4.2, tint: oak(1.05) }], 2)

  // agaves before the basin and in the bed at the end of the pool
  const rosettes: { at: Point; size: number }[] = []
  const put = (u: number, y: number, v: number, size: number) => rosettes.push({ at: [u, y, v], size })
  for (let i = 0; i < 9; i++) put(-8.5 + i * 2.9 + random() * 0.8, first.y, 16.4 + random() * 1.1, 0.75 + random() * 0.5)
  for (const [u, v] of [[16.8, 3], [18.3, 4.6], [17, 6.4], [18.6, 8.4], [17.2, 9.8]]) put(u, -0.05, v, 0.8 + random() * 0.4)
  for (const [u, v] of TUBS) put(u, 0.6, v, 0.85)
  for (const [u, v] of [[-16.6, -7.3], [-17.3, -5.2], [-15.9, -4.3]] as const) put(u, 0.2, v, 0.9 + random() * 0.3)
  for (let i = 0; i < 8 * few; i++) put(between(-10, 17), second.y, between(22.3, 24), 0.7 + random() * 0.6)
  for (let i = 0; i < 9 * few; i++) put(between(-21, 23), third.y, between(28.6, 30.6), 0.8 + random() * 0.6)
  for (let i = 0; i < 9; i++) { const [u, v] = [-21.4 - (i % 3) * 2.4, 3 + i * 1.05]; put(u, at(u, v), v, 0.8 + random() * 0.4) }
  to.crowd(to.shape(`agave ${whole}`, () => agave(whole)), rosettes.map(({ at: spot, size }) => ({ at: spot, turn: random() * 6.3, size })), { name: 'agaves', frame: 'building', finish: 'blade', casts: true, receives: true })

  // rosemary that hangs over the walls, and round clipped shrubs
  const green = (r: number, g: number, b: number) => new Color(r, g, b).multiplyScalar(0.9 + random() * 0.25)
  const shrubs: Stand[] = []
  /** The path lamps and those at the foot of the walls shine on what grows near them. */
  const shrub = (u: number, y: number, v: number, high: number, wide: number, tint: Color) => {
    const near = PATH_LAMPS.reduce((most, [a, b, c]) => Math.max(most, Math.exp(-Math.hypot(u - a, y - b, v - c) / 2.4)), 0)
    shrubs.push({ at: [u, y, v], turn: random() * 6.3, size: [wide, high, wide], colour: tint.multiply(new Color(1.05 + near * 1.9, 1.05 + near * 1.3, 1 + near * 0.55)) })
  }
  for (const [each, n] of [[first, 24], [second, 20], [third, 16]] as const) for (let i = 0; i < n * few; i++) {
    const u = between(SIDES[0] + 1, SIDES[1] - 1)
    if (each === first && u < -14) continue
    shrub(u, each.y - 0.1, frontAt(each, u) - 0.8 - random() * 0.5, 0.75 + random() * 0.6, 0.75 + random() * 0.45, green(0.98, 1.05, 1.1))
  }
  for (let i = 0; i < 7; i++) shrub(16.5 + random() * 2.6, -0.1, 2.2 + i * 1.25, 0.8 + random() * 0.5, 0.7, green(0.95, 1.05, 1.05))
  for (const [u, v] of [[-17.5, -7.9], [-15.7, -6.3], [-17.6, -4], [-15.7, -8]] as const) shrub(u, 0.15, v, 0.85 + random() * 0.4, 0.7, green(1, 1.05, 1.05))
  // the slope beside the steps, which one sees from the left end of the house
  for (let i = 0; i < 16 * few; i++) { const [u, v] = [between(-29, -20.8), between(2.6, 12)]; shrub(u, at(u, v) - 0.1, v, 0.7 + random() * 0.6, 0.75 + random() * 0.4, green(0.98, 1.05, 1.05)) }
  for (let i = 0; i < 4; i++) shrub(-15 + i * 0.7, -0.1, 10.2 + random() * 0.3, 0.7 + random() * 0.3, 0.62, green(0.95, 1, 1.05))
  to.crowd(to.shape(`rosemary ${whole}`, () => rosemary(whole)), shrubs, { name: 'own trees rosemary', frame: 'building', finish: 'leaves', casts: true, receives: true })
  plant('laurel', [[-12.9, -11.9], [-14.6, -12], [-16.4, -11.9], [14.6, -3.4], [15.1, -5.3]].map(([u, v]) => ({ at: [u, v] as const, y: -0.1, high: 1.9 + random() * 0.6, wide: 1.1, tint: green(0.9, 0.95, 0.9) })), 1)

  // lavender in drifts, grasses, and bougainvillea over a third of the wall
  const clumps: Parameters<Work['flowers']>[0][number][] = []
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]
  const big = detail.garden === 'whole' ? 1 : 1.35
  const drift = (n: number, [u0, u1]: Span, [v0, v1]: Span, y: number, colours: readonly string[], size = 0.55) => {
    for (let i = 0; i < n * few; i++) clumps.push({ at: [between(u0, u1), between(v0, v1)], y: y + random() * 0.12, size: (size + random() * 0.25) * big, colour: pick(colours) })
  }
  const LAVENDER = ['#8072b4', '#6d62a6', '#978ac4', '#6f7f6a']
  drift(150, [-13, -3], [15.5, 16.3], first.y, LAVENDER)
  drift(170, [3, 19], [17.1, 18], first.y, LAVENDER)
  drift(120, [-10, 16], [22, 23], second.y, LAVENDER)
  drift(110, [-29, 12], [WALL.v - 1.5, WALL.v - 0.7], WALL.high - 0.1, LAVENDER)
  drift(90, [-21, 24], [28.2, 29.2], third.y, LAVENDER)
  drift(60, [-22, 24], [18.9, 19.7], second.y, ['#a9b98a', '#c9d3a6', '#93a374'], 0.4)
  drift(60, [-22, 24], [25, 26], third.y, ['#a9b98a', '#c9d3a6', '#93a374'], 0.4)
  drift(70, [-10, 15], [BASIN.v[1] + 0.5, BASIN.v[1] + 0.75], first.y + 0.02, ['#dfe4c8', '#a9b98a', '#c9d3a6'], 0.3)
  flowers(clumps, 'flower', true)
  const climbing: typeof clumps = []
  const PINK = ['#b23a6b', '#a02c5f', '#c64f80', '#8f2857']
  for (let i = 0; i < 520 * few; i++) {
    const u = -23.5 + 8.6 * Math.sqrt(random())
    const hang = Math.sin(u * 1.7) * 0.5 + Math.sin(u * 3.1) * 0.4 + 2.2
    climbing.push({ at: [u, WALL.v + 0.05 + random() * 0.28], y: WALL.high + 0.25 - random() ** 1.4 * hang, size: (0.5 + random() * 0.35) * big, colour: pick(PINK) })
  }
  flowers(climbing, 'flower', true)
  if (!whole) return
  const tufts: typeof clumps = []
  for (let i = 0; i < 260; i++) tufts.push({ at: [between(-14.4, 15.2), between(-12.4, -1.7)], y: ROOF + 0.06, size: 0.22 + random() * 0.24, colour: pick(['#8a9468', '#737f52', '#a89a62', '#9c6a52']) })
  flowers(tufts, 'hedge')
}
