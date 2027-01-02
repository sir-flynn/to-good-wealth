import type { Spot } from '../../kit/building/Faces'
import { offset } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import type { Work } from '../kind'
import { oval } from '../curves'
import { avenueAt, bearing } from './measures'
import { clockwise, turnedBox } from './parts'

// The campus round about, in a few thousand faces: windows are painted on, and the outlines, the heights and the roofs are built.

/** How the avenue and what stands along it is turned from the plot, in radians. */
const ALONG = Math.atan(-0.364)
/** Sorts of front, as the finish `campus` knows them. */
const [BANDS, FINNED, SINGLE] = [0, 10, 20]

const FORMS = ['bars', 'court', 'wing', 'body'] as const

export interface Block { at: Spot; wide: number; deep: number; way?: number; high: number; storeys: number; sort: number; colour: string; roof?: string; bay?: number; /** What stands on its roof, as a share of it. */ plant?: number; /** One body, two bars with a lower link, a ring round a court, or a bar with a low wing. */ form?: 'body' | 'bars' | 'court' | 'wing' }

/** Laboratories along the avenue and across the street, and the car park house. Those on the map where they stand are left out. */
export const BLOCKS: readonly Block[] = [
  ...[-150, -82, -12, 62, 134].map((v, i): Block => ({ at: [avenueAt(v) - 42 - i % 2 * 4, v], wide: 50, deep: [58, 50, 56, 60, 52][i], way: ALONG, high: [19, 17, 21, 18, 16][i], storeys: [4, 4, 5, 4, 4][i], sort: [BANDS, FINNED, BANDS, SINGLE, BANDS][i], colour: ['#d3d1cb', '#aeb4b6', '#c4c1b9', '#b9a58e', '#d6d4ce'][i], plant: 0.3, form: FORMS[i % 4] })),
  ...[-92, -22, 62, 132].map((u, i): Block => ({ at: [u, [128, 136, 134, 126][i]], wide: [52, 50, 54, 48][i], deep: [46, 50, 50, 44][i], high: [16, 13, 19, 14][i], storeys: [4, 3, 4, 3][i], sort: [FINNED, BANDS, BANDS, SINGLE][i], colour: ['#a9afb1', '#d4d1ca', '#c9c8c4', '#b79d84'][i], plant: 0.3, form: FORMS[(i + 2) % 4] })),
  { at: bearing(215, 72), wide: 62, deep: 56, high: 6.5, storeys: 2, sort: BANDS, colour: '#c6c3ba', plant: 0.15 },
  { at: bearing(262, 20), wide: 74, deep: 40, high: 15, storeys: 3, sort: FINNED, colour: '#b3b9ba', plant: 0.3 },
  { at: bearing(300, 300), wide: 46, deep: 80, high: 18, storeys: 4, sort: SINGLE, colour: '#b08e76', plant: 0.3 },
]
/** The hospital with the round end, the glass house round a court, and the laboratory with four silver towers, by their middles. */
export const HOSPITAL: Spot = [48, -232]
export const ROUNDED = bearing(392, 359)
export const LONG_LABS = bearing(465, 338)
export const PARKING = bearing(157, 48)
/** The slabs of the great hospital and its chimney. */
export const SLABS: readonly Block[] = [[405, 40, 92, 20, 31], [462, 47, 84, 22, 31], [520, 41, 110, 24, 27], [560, 52, 70, 26, 31], [430, 55, 60, 40, 14], [500, 33, 80, 46, 16]].map(([far, degrees, wide, deep, high], i): Block => ({
  at: bearing(far, degrees), wide, deep, way: (i % 2) * Math.PI / 2, high, storeys: Math.round(high / 3.6), sort: SINGLE, bay: 3, colour: ['#b9b2a5', '#aea799', '#c0b9ab'][i % 3], plant: 0.25,
}))
export const CHIMNEY = bearing(480, 44)

interface Building { walls: Mass; roofs: Mass; work: Work }

/** Walls round an outline with so many storeys of windows, and a flat roof behind a low parapet. */
function raise({ walls, roofs }: Building, outline: readonly Spot[], y: number, high: number, storeys: number, sort: number, colour: string, { bay = 1.6, roof = '#8e8d88', yards = [] as Spot[][], own = 1 } = {}) {
  const ring = clockwise(outline)
  const storey = (high - 0.9) / Math.max(1, storeys)
  const round = (line: readonly Spot[], n: number) => line.forEach((a, i) => {
    const b = line[(i + 1) % line.length]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    walls.wall(a, b, y - 2, y, y + high, colour, [long / Math.max(1, Math.round(long / bay)), storey, storeys, sort + (own * 1.37 + i * 0.7 * n) % 9])
  })
  round(ring, ring.length > 8 ? 0 : 1)
  for (const yard of yards) round(clockwise(yard).reverse(), 0)
  const inner = offset(ring, -0.5)
  ring.forEach((a, i) => {
    const j = (i + 1) % ring.length
    roofs.face([[ring[j][0], y + high, ring[j][1]], [a[0], y + high, a[1]], [inner[i][0], y + high, inner[i][1]], [inner[j][0], y + high, inner[j][1]]], '#c9c7c0')
    roofs.face([[a[0], y + high, a[1]], [ring[j][0], y + high, ring[j][1]], [inner[j][0], y + high - 0.8, inner[j][1]], [inner[i][0], y + high - 0.8, inner[i][1]]], '#b5b3ac')
  })
  roofs.cap(inner, y + high - 0.8, roof, yards)
}

function blocks(to: Building, list: readonly Block[], fine: boolean) {
  const random = chance(311)
  list.forEach(({ at, wide, deep, way = 0, high, storeys, sort, colour, bay, plant = 0, form = 'body' }, i) => {
    const y = to.work.at(...at)
    const [c, s] = [Math.cos(way), Math.sin(way)]
    const spot = (a: number, b: number): Spot => [at[0] + a * wide * c + b * deep * s, at[1] - a * wide * s + b * deep * c]
    /** A part of it: its middle and its size as shares of the whole, and its height in storeys. */
    const part = (a: number, b: number, w: number, d: number, floors: number, kind = sort, tone = colour, yards: Spot[][] = []) => {
      const top = (high - 0.9) / storeys * floors + 0.9
      raise(to, turnedBox(spot(a, b), wide * w, deep * d, way), y, top, floors, kind, tone, { bay, yards, own: i + 1 + w })
      return y + top
    }
    const hums = (a: number, b: number, w: number, d: number, top: number) => raise(to, turnedBox(spot(a, b), wide * w, deep * d, way), top - 0.8, 3.4, 0, FINNED, '#8d9294', { roof: '#7f817f', own: i })
    let top: number
    if (form === 'bars') {
      top = part(-0.31, 0, 0.38, 1, storeys)
      part(0.31, -0.06, 0.38, 0.88, storeys - 1)
      part(0, 0.02, 0.26, 0.7, storeys - 1, FINNED, '#aab4b6')
      hums(-0.31, -0.12, 0.2, 0.55, top)
    } else if (form === 'court') {
      top = part(0, 0, 1, 1, storeys, sort, colour, [turnedBox(at, wide * 0.38, deep * 0.38, way)])
      hums(0.34, 0, 0.18, 0.6, top)
    } else if (form === 'wing') {
      top = part(-0.14, -0.2, 0.72, 0.6, storeys)
      part(0.12, 0.28, 0.76, 0.4, storeys - 2, FINNED, '#a59a86')
      hums(-0.14, -0.2, 0.44, 0.24, top)
    } else {
      top = part(0, 0, 1, 1, storeys - 1)
      raise(to, turnedBox(at, wide * 0.8, deep * 0.8, way), top - 0.8, 4.4, 1, FINNED, '#a8b0b2', { own: i })
      if (plant) hums(0.1, 0, 0.4, 0.3, top + 3.6)
    }
    if (!fine) return
    for (let m = 0; m < 3; m++) { // small things that hum as well
      const box = turnedBox(spot(-0.3 + random() * 0.04 - (form === 'court' ? 0.06 : 0), -0.36 + m * 0.09), 2.4, 2, way)
      box.forEach((corner, j) => to.roofs.wall(corner, box[(j + 1) % 4], top - 0.8, y, top + 1.2, '#a5a7a6'))
      to.roofs.cap(box, top + 1.2, '#9a9c9b')
    }
  })
}

/** The hospital: a long oval, blunt at its near end, in pale panels with fins of soft colours before its windows, round a garden court. */
function hospital(to: Building, fine: boolean) {
  const { k, at } = to.work
  const y = at(...HOSPITAL)
  const sides = fine ? 40 : 20
  const [c, s] = [Math.cos(ALONG), Math.sin(ALONG)]
  const ring = (wide: number, deep: number) => oval([0, 0], 1, 1, 0, 360, sides).slice(1).map(([a, b]): Spot => {
    // blunter than an oval: both ends are nearly half rounds
    const [p, q] = [Math.sign(a) * Math.abs(a) ** 0.8 * wide, Math.sign(b) * Math.abs(b) ** 0.8 * deep]
    return [HOSPITAL[0] + p * c + q * s, HOSPITAL[1] - p * s + q * c]
  })
  raise(to, ring(42.5, 75), y, 24, 5, BANDS, '#dedbd2', { bay: 1.9, yards: [ring(18, 46)], own: 3 })
  k.group = 'own hospital'
  const line = clockwise(ring(42.9, 75.4))
  const tones = ['#8fa69a', '#b7a07e', '#9fb0b9', '#c0b49c']
  for (let n = 0; n < 5; n++) k.sweep('painted', line, [[0, y + n * 4.62 + 4.3], [0.5, y + n * 4.62 + 4.35], [0.5, y + n * 4.62 + 4.6], [0, y + n * 4.62 + 4.65]], '#e0ddd5')
  if (!fine) return
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length]
    for (let m = 0; m < 3; m++) for (let n = 0; n < 5; n++) {
      if ((i * 7 + m * 3 + n * 5) % 4 === 0) continue
      const t = (m + 0.3) / 3
      const [p, q] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const [du, dv] = [(b[1] - a[1]) / long * 0.55, -(b[0] - a[0]) / long * 0.55]
      const low = y + n * 4.62 + 0.9
      for (const way of [1, -1]) k.quad('painted', [p + (way > 0 ? 0 : du), low, q + (way > 0 ? 0 : dv)], [p + (way > 0 ? du : 0), low, q + (way > 0 ? dv : 0)], [p + (way > 0 ? du : 0), low + 3.4, q + (way > 0 ? dv : 0)], [p + (way > 0 ? 0 : du), low + 3.4, q + (way > 0 ? 0 : dv)], tones[(i + n) % 4])
    }
  })
}

/** The large glass house: three softly rounded corners round a court, its front folded like the teeth of a saw. */
function rounded(to: Building, fine: boolean) {
  const y = to.work.at(...ROUNDED)
  const teeth = fine ? 66 : 33
  const ring = (reach: number, fold: number): Spot[] => Array.from({ length: teeth * (fold ? 2 : 1) }, (_, i): Spot => {
    const a = i / (teeth * (fold ? 2 : 1)) * Math.PI * 2
    const r = reach * (1 + 0.1 * Math.cos(3 * a)) + (i % 2 ? fold : 0)
    return [ROUNDED[0] + Math.sin(a) * r, ROUNDED[1] + Math.cos(a) * r]
  })
  raise(to, ring(70, 2.2), y, 19, 4, FINNED, '#c4cccc', { bay: 1.7, yards: [ring(34, 0).slice()], roof: '#a3a7a2', own: 5 })
}

/** The real laboratory of which ours has its thought and nothing else: two long glass bars, and silver towers with dark heads. */
function longLabs(to: Building) {
  const [u, v] = LONG_LABS
  const y = to.work.at(u, v)
  for (const side of [-1, 1]) {
    raise(to, turnedBox([u + side * 17, v], 21, 104), y, 17, 3, BANDS, '#c2c6c7', { own: side + 4 })
    for (const along of [-28, 26]) {
      const at: Spot = [u + side * 33, v + along]
      raise(to, turnedBox(at, 9, 12), y, 25, 1, FINNED, '#c8ccce', { bay: 40, own: 2 })
      raise(to, turnedBox(at, 6.5, 9), y + 24, 6, 1, FINNED, '#3b3f42', { bay: 40, roof: '#4a4d4f', own: 2 })
    }
  }
  raise(to, turnedBox(LONG_LABS, 13, 90), y, 18.5, 1, FINNED, '#aab2b4', { bay: 3, own: 7 })
}

/** Four open decks for cars, their edges pale and the lamps on between them. */
function parking({ walls, roofs, work: { k, at, whole } }: Building) {
  const y = at(...PARKING)
  const [wide, deep] = [66, 34]
  const ring = turnedBox(PARKING, wide, deep)
  for (let n = 0; n < 4; n++) {
    const low = y + n * 3
    k.group = 'own car park'
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 4]
      roofs.wall(a, b, low + (n ? -0.3 : -1), low, low + 1.15, '#b5b2a9')
    })
    const inner = turnedBox(PARKING, wide - 3, deep - 3)
    inner.forEach((a, i) => walls.wall(a, inner[(i + 1) % 4], low, low, low + 2.7, '#6d6a64', [5.2, 2.7, 1, FINNED + n + i]))
    roofs.cap(ring, low + (n === 3 ? 0.1 : 0.02), '#8b8982')
  }
  if (!whole) return
  for (let i = 0; i <= 11; i++) for (const side of [-1, 1]) {
    const [u, v] = [PARKING[0] - wide / 2 + wide * i / 11, PARKING[1] + side * (deep / 2 + 0.15)]
    k.box('painted', [u - 0.18, y - 1, v - 0.18], [u + 0.18, y + 12.4, v + 0.18], '#8f9496')
  }
}

/** Brown brick, square, some seventy metres high, and the slabs at its foot. */
function chimney({ work: { k, at } }: Building) {
  const [u, v] = CHIMNEY
  const y = at(u, v)
  k.group = 'own chimney'
  const ring = (half: number) => turnedBox(CHIMNEY, half * 2, half * 2, 0.3)
  const [low, high] = [ring(3.4), ring(2.7)]
  low.forEach((a, i) => {
    const j = (i + 1) % 4
    k.quad('brick', [low[j][0], y - 2, low[j][1]], [a[0], y - 2, a[1]], [high[i][0], y + 66, high[i][1]], [high[j][0], y + 66, high[j][1]], '#6f4c3a')
  })
  k.sweep('brick', high, [[0, y + 63], [0.35, y + 64], [0.35, y + 69.6], [-0.6, y + 70]], '#5d4133')
}

export function neighbours(work: Work) {
  const fine = work.whole
  const all: Building = { walls: new Mass(true), roofs: new Mass(), work }
  blocks(all, BLOCKS, fine)
  blocks(all, SLABS, false)
  hospital(all, fine)
  rounded(all, fine)
  longLabs(all)
  parking(all)
  chimney(all)
  work.to.add(all.walls.shape()!, { name: 'own campus walls', frame: 'building', finish: 'campus', casts: fine, receives: true })
  work.to.add(all.roofs.shape()!, { name: 'own campus roofs', frame: 'building', finish: 'concrete', casts: fine, receives: true })
}
