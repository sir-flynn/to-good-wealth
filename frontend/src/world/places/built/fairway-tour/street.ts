import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import { alongLine } from '../../kit/land/rows'
import type { Work } from '../kind'
import { frame, holes, type Lights, pots } from './masonry'
import { LANE, ROW } from './measures'

/** One house of a row: how wide, its storeys over the street, where its bays stand as shares of its width, and its colours. */
interface House { wide: number; floors: number; bays?: readonly number[]; colour: string; roof?: string; shop?: string; /** Gables to the street, as shares of its width. */ gables?: readonly number[]; deep?: number; finish?: string; storey?: number }

const PALE = '#cbb793'
const STOREY = 3.25

/** A row of houses along a line, its fronts on the left of the way it runs. Each is a little different, as if built by another hand. */
export function row(k: Kit, from: Spot, to: Spot, houses: readonly House[], ground: (u: number, v: number) => number, fine: boolean) {
  const W = wall(from, to)
  let s = 0
  houses.forEach((house, i) => {
    const [a, b] = [s, s + house.wide]
    s = b
    one(k, W, a, b, house, ground(...W.spot((a + b) / 2, 0)), fine, i, [!i, i === houses.length - 1])
  })
}

function one(k: Kit, W: Wall, a: number, b: number, { wide, floors, bays = [], colour, roof = '#54565a', shop, gables = [], deep = 11, finish = 'stone', storey = STOREY }: House, base: number, fine: boolean, n: number, ends: readonly [boolean, boolean]) {
  const low = shop ? 3.9 : storey + 0.2
  const top = base + low + floors * storey
  const half = Math.min(1.75, wide * 0.17)
  const between = [0, ...bays.map((at) => at * wide), wide]
  // windows stand in the pieces of wall that the bays leave free
  const free = bays.length ? between.slice(1).map((end, i) => [between[i] + (i ? half : 0.3), end - (i + 1 < between.length - 1 ? half : 0.3)]).filter(([p, q]) => q - p > 1.7).map(([p, q]) => (p + q) / 2) : Array.from({ length: Math.round(wide / 3) }, (_, i) => (i + 0.5) * wide / Math.round(wide / 3))
  const lights: Lights[] = []
  for (let f = 0; f < floors; f++) for (const at of free) lights.push({ s: a + at, y0: base + low + f * storey + 0.75, y1: base + low + f * storey + 2.6, widths: [1.1], nx: 1, ny: 2, floor: f + 1, colour: PALE })
  const door = a + (shop ? wide - 1.1 : free[0] ?? wide / 2)
  const more: Opening[] = [{ s: door, w: 1.1, y0: base + 0.15, y1: base + 2.5, type: GLAZING.timber, nx: 1, ny: 1, sill: false, dark: true }]
  if (!shop) for (const at of free.slice(1)) lights.push({ s: a + at, y0: base + 0.9, y1: base + 2.8, widths: [1.1], nx: 1, ny: 2, colour: PALE })
  k.front(finish, W, base - 3, top, [...lights.flatMap(holes), ...more], colour, 0, a, b)
  if (fine) for (const each of lights) frame(k, W, each)
  for (const at of bays) canted(k, W, a + at * wide, half, shop ? base + low : base, top, { colour, finish, low: shop ? 0 : low, storey, floors: shop ? floors : floors + 1 }, fine)
  if (shop) front(k, W, a + 0.25, b - 0.25, base, low, shop, door)

  // the roof: a slope to the street and one behind, with an upstand of stone between neighbours
  const [ridge, eaves] = [top + deep * 0.42, top]
  const at = (s: number, y: number, out: number): Point => W.at(s, y, out)
  k.quad('slate', at(b, eaves, 0.25), at(a, eaves, 0.25), at(a, ridge, -deep / 2), at(b, ridge, -deep / 2), roof)
  k.quad('slate', at(a, eaves, -deep), at(b, eaves, -deep), at(b, ridge, -deep / 2), at(a, ridge, -deep / 2), roof)
  k.block('ashlar', W, a, b, top - 0.34, top - 0.04, -0.05, 0.3, PALE)
  for (const [end, way] of [[a, -1], [b, 1]] as const) {
    const side = (out0: number, y0: number, out1: number, y1: number) => (way > 0 ? k.quad(finish, at(end, y0, -deep), at(end, y0, out0), at(end, y1, out1), at(end, y1, -deep), colour) : k.quad(finish, at(end, y0, out0), at(end, y0, -deep), at(end, y1, -deep), at(end, y1, out1), colour))
    side(0, base - 3, 0, top)
    if (way > 0) k.tri(finish, at(end, top, -deep), at(end, top, 0), at(end, ridge, -deep / 2), colour)
    else k.tri(finish, at(end, top, 0), at(end, top, -deep), at(end, ridge, -deep / 2), colour)
  }
  for (const [end, from, to] of [[0, W.spot(a, -deep), W.spot(a, 0)], [1, W.spot(b, 0), W.spot(b, -deep)]] as const) {
    if (!ends[end]) continue
    const side = wall(from, to)
    for (let f = 0; f <= floors; f++) for (const s of [0.28, 0.72]) {
      const y = base + (f ? low + (f - 1) * storey : 0) + 0.85
      k.block('ashlar', side, s * deep - 0.74, s * deep + 0.74, y - 0.2, y + 2.2, -0.05, 0.05, PALE)
      k.pane(side, s * deep - 0.52, s * deep + 0.52, y, y + 1.95, 0.07, { nx: 1, ny: 2, floor: f })
    }
  }
  if (fine) { // the side nobody photographs
    const rear = wall(W.spot(b, -deep), W.spot(a, -deep))
    const n = Math.max(2, Math.round(wide / 4))
    for (let f = 0; f <= floors; f++) for (let i = 0; i < n; i++) {
      const [s, y] = [(i + 0.5) * wide / n, base + (f ? low + (f - 1) * storey : 0) + 0.9]
      k.pane(rear, s - 0.5, s + 0.5, y, y + 1.8, 0.05, { nx: 2, ny: 2, floor: f })
    }
  }
  k.quad(finish, at(a, base - 3, -deep), at(b, base - 3, -deep), at(b, top, -deep), at(a, top, -deep), colour)
  const inner = (s: number, y: number, out: number): Point => W.at(s, y, out)
  for (const out of [-deep * 0.35, -deep * 0.65]) { // shade within: see `core`
    k.quad('lead', inner(b, base - 1, out), inner(a, base - 1, out), inner(a, top, out), inner(b, top, out), '#2b2b2b')
    k.quad('lead', inner(a, base - 1, out), inner(b, base - 1, out), inner(b, top, out), inner(a, top, out), '#2b2b2b')
  }
  for (const share of gables) gabled(k, W, a + share * wide, half + 0.5, top, { colour, finish, roof }, fine)
  if (!gables.length) for (const share of wide > 9 ? [0.3, 0.7] : [0.5]) if (!bays.length || n % 2) roofWindow(k, W, a + share * wide, top + 0.55, deep, roof)
  const [u, v] = W.spot(b - 0.1, -deep / 2)
  const high = ridge + 1.5
  const along = Math.abs(W.way[0]) > 0.7
  const [x, z] = along ? [0.45, 1.3] : [1.3, 0.45]
  k.box('stone', [u - x, eaves, v - z], [u + x, high, v + z], '#8e7f69')
  k.box('ashlar', [u - x - 0.1, high - 0.3, v - z - 0.1], [u + x + 0.1, high - 0.05, v + z + 0.1], PALE, '')
  if (fine && along) pots(k, [u, v], high, 4, 0.58)
}

/** A bay with three sides and a low roof. */
function canted(k: Kit, W: Wall, s: number, half: number, foot: number, top: number, { colour, finish, low, storey, floors }: { colour: string; finish: string; low: number; storey: number; floors: number }, fine: boolean) {
  const line: Spot[] = [[s - half, 0], [s - half * 0.55, 0.95], [s + half * 0.55, 0.95], [s + half, 0]].map(([at, out]) => W.spot(at, out))
  const up = top - 0.2
  line.slice(1).forEach((b, i) => {
    const side = wall(line[i], b)
    const openings = Array.from({ length: floors }, (_, f): Opening => {
      const y = foot + (f && low ? low + (f - 1) * storey : f * storey)
      return { s: side.length / 2, w: Math.min(i === 1 ? 1.35 : 0.72, side.length - 0.3), y0: y + 0.8, y1: y + 2.7, nx: 1, ny: 2, floor: f + 1, recess: 0.14 }
    })
    k.front(finish, side, low ? foot - 3 : foot, up, openings, colour)
  })
  if (fine) for (let f = 1; f < floors; f++) {
    const y = foot + (low ? low + (f - 1) * storey : f * storey)
    k.sweep('ashlar', line, [[0, y - 0.05], [0.1, y], [0.1, y + 0.2], [0, y + 0.24]], PALE, false)
  }
  k.sweep('ashlar', line, [[0, up - 0.25], [0.16, up - 0.15], [0.18, up + 0.1], [0, up + 0.12]], PALE, false)
  const peak = W.at(s, up + 1, 0)
  line.slice(1).forEach(([u, v], i) => k.tri('lead', [line[i][0], up + 0.1, line[i][1]], [u, up + 0.1, v], peak, '#6a6e73'))
  if (!low) k.tri(finish, [line[0][0], foot, line[0][1]], [line[3][0], foot, line[3][1]], W.at(s, foot, 0.95), colour)
}

/** A gable that stands up from the front with a window in it. */
function gabled(k: Kit, W: Wall, s: number, half: number, top: number, { colour, finish, roof }: { colour: string; finish: string; roof: string }, fine: boolean) {
  const peak = top + half * 1.35
  const at = (a: number, y: number, out: number): Point => W.at(a, y, out)
  k.tri(finish, at(s + half, top, 0.04), at(s - half, top, 0.04), at(s, peak, 0.04), colour)
  k.pane(W, s - 0.42, s + 0.42, top + 0.2, top + 1.45, 0.07, { nx: 1, ny: 2, floor: 3 })
  const back = -(peak - top) / 0.84 - 0.4
  k.quad('slate', at(s + half + 0.1, top - 0.05, 0.16), at(s, peak + 0.1, 0.16), at(s, peak + 0.1, back), at(s + half + 0.1, top - 0.05, back), roof)
  k.quad('slate', at(s, peak + 0.1, 0.16), at(s - half - 0.1, top - 0.05, 0.16), at(s - half - 0.1, top - 0.05, back), at(s, peak + 0.1, back), roof)
  if (fine) for (const way of [-1, 1]) {
    const [a, b] = way > 0 ? [[s + half + 0.12, top - 0.1], [s, peak]] : [[s, peak], [s - half - 0.12, top - 0.1]]
    k.quad('ashlar', at(a[0], a[1], 0.18), at(b[0], b[1], 0.18), at(b[0], b[1] + 0.22, 0.18), at(a[0], a[1] + 0.22, 0.18), PALE)
  }
}

/** A small dormer in the slope towards the street. */
function roofWindow(k: Kit, W: Wall, s: number, y: number, deep: number, roof: string) {
  const back = -0.65
  const at = (a: number, up: number, out: number): Point => W.at(s + a, y + up, out)
  k.pane(W, s - 0.5, s + 0.5, y + 0.1, y + 1.4, back + 0.02, { nx: 2, ny: 2, floor: 3 })
  k.quad('painted', at(0.68, -0.4, back), at(-0.68, -0.4, back), at(-0.68, 1.55, back), at(0.68, 1.55, back), '#d9d4c6')
  k.quad('slate', at(0.68, -0.5, back - 3), at(0.68, -0.5, back), at(0.68, 1.55, back), at(0.68, 1.55, back - 3), roof)
  k.quad('slate', at(-0.68, -0.5, back), at(-0.68, -0.5, back - 3), at(-0.68, 1.55, back - 3), at(-0.68, 1.55, back), roof)
  k.tri('painted', at(0.8, 1.55, back + 0.1), at(-0.8, 1.55, back + 0.1), at(0, 2.2, back + 0.1), '#d9d4c6')
  k.quad('slate', at(0.8, 1.55, back + 0.12), at(0, 2.2, back + 0.12), at(0, 2.2, -deep / 2), at(0.8, 1.55, -deep / 2), roof)
  k.quad('slate', at(0, 2.2, back + 0.12), at(-0.8, 1.55, back + 0.12), at(-0.8, 1.55, -deep / 2), at(0, 2.2, -deep / 2), roof)
}

/** A shop front of painted wood: posts, a board without a word on it, and great panes. */
function front(k: Kit, W: Wall, a: number, b: number, base: number, high: number, colour: string, door: number) {
  k.block('gloss', W, a, b, base + high - 0.85, base + high - 0.25, 0, 0.24, colour)
  k.block('gloss', W, a - 0.05, b + 0.05, base + high - 0.25, base + high - 0.14, 0, 0.36, '#d2c8b0')
  k.block('gloss', W, a, door - 0.7, base - 1, base + 0.55, 0, 0.14, colour)
  const n = Math.max(2, Math.round((door - 0.7 - a) / 2.1))
  const step = (door - 0.7 - a) / n
  for (let i = 0; i < n; i++) k.face('plate', W, a + i * step + 0.06, a + (i + 1) * step - 0.06, base + 0.55, base + high - 0.85, 0.06, '#4a5058')
  for (let i = 0; i <= n; i++) k.block('gloss', W, a + i * step - 0.09, a + i * step + 0.09, base - 1, base + high - 0.85, 0, 0.16, colour, 'tb')
}

const [GREY, BUFF, WARM, DARK] = ['#9a8f7d', '#b5a27f', '#a98f6c', '#857b6c']
/** The row along the lane, from the far end to the corner, and the villas on the road over the cliffs. */
export function rows({ k, at, detail }: Work) {
  const fine = detail.mouldings
  k.group = 'own row'
  const was = k.trim
  k.trim = { finish: 'ashlar', colour: PALE, reveal: '#9c8a6b' }
  row(k, [-181, ROW], [25, ROW], [
    { wide: 15, floors: 2, bays: [0.22, 0.78], colour: GREY, gables: [0.22, 0.78] },
    { wide: 11, floors: 2, bays: [0.3], colour: BUFF },
    { wide: 13.5, floors: 3, bays: [0.25, 0.75], colour: WARM },
    { wide: 9, floors: 2, colour: '#cdc4ae', finish: 'harl', shop: '#26352f' },
    { wide: 16, floors: 3, bays: [0.2, 0.8], colour: GREY, gables: [0.5] },
    { wide: 12, floors: 2, bays: [0.28], colour: DARK, gables: [0.28] },
    { wide: 14, floors: 3, colour: BUFF, shop: '#1f2b3a' },
    { wide: 10.5, floors: 2, bays: [0.5], colour: GREY },
    { wide: 15, floors: 3, bays: [0.24, 0.76], colour: WARM, gables: [0.24, 0.76] },
    { wide: 11, floors: 3, colour: DARK, shop: '#3a1f20' },
    { wide: 13, floors: 2, bays: [0.26, 0.74], colour: BUFF },
    { wide: 9.5, floors: 3, colour: '#c9bda4', finish: 'harl', shop: '#22332b' },
    { wide: 14.5, floors: 3, bays: [0.22, 0.78], colour: GREY, gables: [0.5] },
    { wide: 12, floors: 2, bays: [0.3], colour: WARM, shop: '#2a2430' },
    { wide: 15, floors: 3, bays: [0.25, 0.75], colour: BUFF, gables: [0.25, 0.75] },
    { wide: 14.5, floors: 3, colour: GREY, shop: '#1e2c38' },
  ], (u) => at(u, LANE + 2), fine)
  k.group = 'own villas'
  const villa = { deep: 13, storey: 3.6 }
  const ground = (u: number, v: number) => at(u, v) + 0.2
  row(k, [94, 50.5], [148, 60], [{ ...villa, wide: 17, floors: 3, bays: [0.2, 0.8], colour: GREY, gables: [0.2, 0.8] }, { ...villa, wide: 18, floors: 3, bays: [0.5], colour: WARM, gables: [0.5] }, { ...villa, wide: 19, floors: 2, bays: [0.2, 0.8], colour: DARK, gables: [0.2, 0.8] }], ground, fine)
  for (const [u, v, colour, bays] of [[162, 64, BUFF, [0.25, 0.75]], [190, 72, GREY, [0.5]], [216, 80, WARM, [0.2, 0.8]], [246, 90, DARK, [0.25]], [274, 100, BUFF, [0.3, 0.8]]] as const) row(k, [u, v], [u + 17, v + 5], [{ ...villa, wide: 17.6, floors: 2, bays, colour, gables: bays }], ground, fine)
  // low walls along the gardens, and hedges behind them
  for (const line of [[92, 46, 150, 55.4, 236, 76, 300, 95], [198, 36, 290, 59, 400, 88]]) {
    alongLine(k, 'rubble', line, at, { high: 1.1, thick: 0.45, colour: '#94876f', step: 9 })
    alongLine(k, 'hedge', line.map((value, i) => value + (i % 2 ? (line[0] < 100 ? 1 : -1) : 0)), at, { high: 1.7, thick: 1.1, colour: '#4d5f2c', step: 9 })
  }
  // on the side of the sea
  for (const [u, v, colour, bays] of [[206, 31, GREY, [0.3, 0.7]], [240, 39, WARM, [0.5]], [268, 46, DARK, [0.2, 0.8]], [330, 66, BUFF, [0.5]], [372, 76, GREY, [0.25, 0.75]]] as const) row(k, [u + 20, v], [u, v - 5], [{ ...villa, wide: 20.6, floors: 2, bays, colour, gables: bays }], ground, fine)
  k.trim = was
}
