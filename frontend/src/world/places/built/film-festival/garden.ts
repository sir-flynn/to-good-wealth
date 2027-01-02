import type { Point, Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { alongLine } from '../../kit/land/rows'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import type { Work } from '../kind'
import { FRONT, LANES, LEFT, MOUTH, NEAR, RIGHT, road, ROAD_TURN, SECOND, SMALL } from './measures'
import { Color } from 'three'
import { blueChair, chairAt, CHAIRS, GARDEN, many, patches } from './square'
import { palms as seaPalms } from './trees'

/** The lawns between the square and the sea, from corner to corner along the road and over it. */
const LAWNS: [number, number, number, number][] = [[GARDEN + 2, 8, 70, 39], [75, 8, 108, 39], [GARDEN + 12, -30, 70, 2], [75, -30, 108, 2]]
const ROUND = 2.6
/** A box with round corners, by its places along the road. */
function bed(s0: number, t0: number, s1: number, t1: number, round = ROUND, by = 0): Spot[] {
  const r = Math.max(0.3, round - by)
  const corner = (s: number, t: number, a: number) => Array.from({ length: 6 }, (_, i): Spot => road(s + Math.cos(a + i / 5 * Math.PI / 2) * r, t + Math.sin(a + i / 5 * Math.PI / 2) * r))
  const [a, b, c, d] = [s0 + by + r, t0 + by + r, s1 - by - r, t1 - by - r]
  return [...corner(c, d, 0), ...corner(a, d, Math.PI / 2), ...corner(a, b, Math.PI), ...corner(c, b, Math.PI * 1.5)]
}
const closed = (line: Spot[]) => [...line, line[0]].flat()

const [BOX, LAWN, SOIL] = ['#7cab57', '#7fa355', '#4b3c2c']
/** What stands over the small lamps in the grass has their light in its leaves. */
const LIT = [2.1, 1.9, 1.15] as const
const BLOOMS = ['#f3efe4', '#f6d6a8', '#e9a8b8', '#ffffff', '#b9a3d6']

function planting(work: Work) {
  const { k, at, plant, flowers, whole, detail } = work
  const random = chance(77)
  k.group = NEAR
  const spots: Parameters<Work['flowers']>[0][number][] = []
  for (const lawn of LAWNS) {
    alongLine(k, 'hedge', closed(bed(...lawn)), at, { high: 0.55, thick: 0.6, colour: BOX, step: 6 })
    const inner = bed(...lawn, ROUND, 1.1)
    inner.forEach(([u, v], i) => {
      const [p, q] = inner[(i + 1) % inner.length]
      const n = Math.hypot(p - u, q - v) * (whole ? 3.4 : detail.shadows ? 0.7 : 0.4)
      for (let j = 0; j < n; j++) spots.push({ at: [u + (p - u) * j / n + random() * 0.5, v + (q - v) * j / n + random() * 0.5], size: (whole ? 0.3 : 0.42) + random() * 0.14, colour: BLOOMS[Math.floor(random() * BLOOMS.length)] })
    })
  }
  const palms: { at: Spot; high: number; y?: number }[] = []
  // date palms along the strip in the road, and on the pavement over it
  for (let s = -92; s < 110; s += 12.5) palms.push({ at: road(s + random() * 2, 55.5), high: 10 + random() * 3 })
  for (let s = -84; s < 30; s += 17) if (Math.abs(s - 2) > 14) palms.push({ at: road(s, 71.5), high: 9 + random() * 2 })
  // in the gardens, and before the glass
  const near: typeof palms = [[-30.5, 12], [-36.5, 21], [-45, 27], [27.5, 12.5], [25.5, 25]].map(([u, v], i) => ({ at: [u, v], high: 10.5 + (i * 1.7) % 2.6 }))
  for (const [s0, t0, s1, t1] of LAWNS) for (const [p, q] of [[0.24, 0.2], [0.7, 0.8], [0.86, 0.3]]) palms.push({ at: road(s0 + (s1 - s0) * p, t0 + (t1 - t0) * q), high: 9 + random() * 4 })
  for (let s = 52; s < 112; s += 11) palms.push({ at: road(s, -37.5), y: 0, high: 9 + random() * 2.5 })
  const few = detail.garden === 'plain' && !detail.shadows
  seaPalms(work, near, true, LIT)
  seaPalms(work, palms.filter((_, i) => !few || i % 2 === 0), false, [1.5, 1.35, 0.95])
  plant('palm', [{ at: road(40, 27), high: 11 }, { at: road(56, -16), high: 10 }, { at: road(88, 30), high: 12 }, { at: [49, 12] as Spot, high: 10 }].map((each) => ({ ...each, tint: new Color(...LIT) })), 1)
  plant('umbrella', LAWNS.flatMap(([s0, t0, s1, t1]) => [[0.72, 0.32], [0.42, 0.66]].map(([p, q]) => ({ at: road(s0 + (s1 - s0) * p, t0 + (t1 - t0) * q), high: 11 + random() * 2.5, tint: new Color(...LIT) }))), 1)
  plant('laurel', [[-34, 1.2], [-31.5, 0.6], [-29, 1.2], [-26.5, 0.5]].map(([u, v]) => ({ at: [u, v] as const, high: 1.2 + random() * 0.5, wide: 1.2, y: 0.3 })), 1)
  // round beds of stone at the feet of the palms that stand in the square
  k.group = NEAR
  for (const { at: [u, v] } of near) {
    k.lathe('ashlar', u, v, [[1.5, 0], [1.5, 0.46], [1.22, 0.46], [1.22, 0.3]], '#d8cdb8', whole ? 20 : 12)
    k.lathe('ashlar', u, v, [[1.22, 0.32], [0, 0.34]], SOIL, whole ? 20 : 12)
    for (let i = 0; i < (whole ? 26 : 10); i++) {
      const [a, r] = [random() * 6.28, 0.3 + random() * 0.8]
      spots.push({ at: [u + Math.sin(a) * r, v + Math.cos(a) * r], y: 0.3, size: (whole ? 0.42 : 0.6) + random() * 0.15, colour: BLOOMS[Math.floor(random() * BLOOMS.length)] })
    }
  }
  k.box('ashlar', [-36, 0, -0.6], [-25, 0.5, 2.2], '#d8cdb8')
  // the strip in the middle of the road
  for (let s = -96; s < 110; s += whole ? 0.9 : detail.shadows ? 3 : 4.4) for (const t of [54.3, 56.8]) spots.push({ at: road(s + random() * 0.5, t + random() * 0.5 - 0.25), y: 0.1, size: (whole ? 0.5 : 0.95) + random() * 0.2, colour: BLOOMS[Math.floor(random() * 3)] })
  flowers(spots, 'flower', true)
}

/** Small lamps in the grass that light the lawns, the hedges and the crowns over them, and two who rest their feet on the blue chairs. */
function evening(work: Work) {
  const { k, at, whole, detail } = work
  const spots: Spot[] = LAWNS.flatMap(([s0, t0, s1, t1]) => [[0.24, 0.2], [0.7, 0.8], [0.86, 0.3], [0.42, 0.66], [0.72, 0.32], [0.1, 0.88], [0.13, 0.15]].map(([p, q]) => road(s0 + (s1 - s0) * p + 1.3, t0 + (t1 - t0) * q + 0.6)))
  k.group = NEAR
  if (whole) for (const [u, v] of spots) {
    const y = at(u, v)
    k.box('iron', [u - 0.09, y, v - 0.09], [u + 0.09, y + 0.16, v + 0.09], '#2c3136')
    k.box('burning', [u - 0.07, y + 0.16, v - 0.07], [u + 0.07, y + 0.19, v + 0.07], '#ffe6b0')
  }
  const grass = spots.map(([u, v]) => ({ at: [u, at(u, v) + 0.09, v] as Point, half: 9.5, long: 19, strong: 1.5, colour: [0.34, 0.4, 0.12] as const }))
  // round the lamps on the square, where the light of the kit's own ends too soon
  const paved = [[-30.5, 12], [-36.5, 21], [-45, 27], [27.5, 12.5], [25.5, 25]].map(([u, v]) => ({ at: [u, 0.09, v] as Point, half: 6.5, long: 13, strong: 0.5, colour: [1, 0.6, 0.3] as const }))
  patches(work, 'own light on lawns', 'pooled', [...(detail.shadows ? grass : grass.filter((_, i) => i % 7 < 4)), ...paved])
}

/** Kerbs, lamps, and black cars in a line before the carpet. */
function street(work: Work) {
  const { k, at, lamps, cars, whole } = work
  k.group = NEAR
  for (const t of [LANES.near, ...LANES.strip, LANES.far]) alongLine(k, 'ashlar', [...road(-97, t), ...road(112, t)], at, { high: 0.14, thick: 0.3, colour: '#c9c2b4', foot: 0.2, step: 16 })
  k.group = NEAR
  const lamp = (u: number, v: number, high: number) => {
    const y = at(u, v)
    k.lathe('iron', u, v, [[0.17, y], [0.15, y + 0.5], [0.07, y + 0.7], [0.05, y + high - 0.2], [0.13, y + high - 0.1]], '#2c3136', 7)
    lamps.push({ u, v, y: y + high + 0.1, round: true })
  }
  for (let s = -88; s < 112; s += whole || work.detail.shadows ? 25 : 62) {
    lamp(...road(s, 42.6), 5)
    lamp(...road(s + 12, 68.4), 5)
  }
  for (const [s, t] of [[GARDEN - 0.4, 22], [GARDEN - 0.4, -4], [72.5, 24], [72.5, -12], [72.5, 5], [95, 5], [60, -33.5], [84, -33.5], [108, -33.5]]) lamp(...road(s, t), 4)
  const line: { at: Spot; turn: number; colour?: string }[] = []
  for (let s = -58; s < 40; s += 7.4) line.push({ at: road(s, 46.2), turn: ROAD_TURN })
  const random = chance(12)
  for (let s = -90; s < 105; s += 10 + random() * 22) line.push({ at: road(s, 50.4), turn: ROAD_TURN, colour: ['#22252c', '#8d9096', '#dcdcd8', '#33465c'][Math.floor(random() * 4)] })
  for (let s = -90; s < 105; s += 9 + random() * 20) line.push({ at: road(s, random() < 0.5 ? 60.5 : 64.4), turn: ROAD_TURN + Math.PI, colour: ['#22252c', '#c9cbce', '#4b2a30', '#2d3a4f', '#17181c'][Math.floor(random() * 5)] })
  cars(whole ? line : line.filter((_, i) => i % (work.detail.shadows ? 2 : 4) === 0))
  if (!whole) return
  k.group = SMALL
  for (const s of [-58 + 7.4 * 6, -58 + 7.4 * 7]) for (const ahead of [0.9, -0.2]) { // two cars at the carpet have their doors open
    const [a, b] = [road(s + ahead, 46.2 - 0.93), road(s + ahead - 0.45, 46.2 - 1.75)]
    for (const [p, q] of [[a, b], [b, a]]) {
      k.quad('gloss', [p[0], 0.35, p[1]], [q[0], 0.35, q[1]], [q[0], 0.95, q[1]], [p[0], 0.95, p[1]], '#15161a')
      k.quad('fittings', [p[0], 0.95, p[1]], [q[0], 0.95, q[1]], [q[0], 1.34, q[1]], [p[0], 1.34, p[1]], '#10151b')
    }
  }
}

export function gardens(work: Work) {
  planting(work)
  evening(work)
  street(work)
  const all = Array.from({ length: CHAIRS }, (_, i) => chairAt(i))
  const chairs = work.whole ? all : all.filter((_, i) => (i > 8 ? i < 13 : i < (work.detail.shadows ? 3 : 0)))
  many(work, 'blue chair', blueChair, chairs.map(({ at: [u, v], turn }) => ({ at: [u, 0.04, v] as Point, turn })))
}

export function paintGrounds(pen: Pen) {
  const fill = (ring: readonly Spot[], colour: string) => {
    pen.beginPath()
    ring.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
    pen.closePath()
    pen.fillStyle = colour
    pen.fill()
  }
  const strip = (t0: number, t1: number, colour: string, s0 = -130, s1 = 190) => fill([road(s0, t0), road(s1, t0), road(s1, t1), road(s0, t1)], colour)
  strip(-44, 130, '#c6b89e', -96, 124)
  strip(-84, -44, '#dcca9f', 46, 190)
  strip(-44, -35, '#c7b796', 40, 190)
  strip(LANES.near, LANES.far, '#48474a', -96, 124)
  strip(...LANES.strip, SOIL, -96, 124)
  for (const t of [49, 62.5]) for (let s = -94; s < 122; s += 6) strip(t - 0.08, t + 0.08, '#cfc8b6', s, s + 3)
  for (const [s, t0, t1] of [[6, 44, 53], [6, 58, 67], [-44, 44, 53], [-44, 58, 67]]) for (let t = t0 + 0.6; t < t1; t += 1.1) strip(t, t + 0.55, '#d9d3c4', s - 1.8, s + 1.8) // where people cross
  fill([[LEFT, FRONT], [SECOND.u1, 4], [SECOND.u1, -150], [LEFT, -76]], '#5a5857') // the service road
  for (const lawn of LAWNS) {
    fill(bed(...lawn, ROUND, -0.5), '#8f8365')
    fill(bed(...lawn), SOIL)
    const inner = bed(...lawn, ROUND, 1.9)
    fill(inner, LAWN)
    pen.save()
    pen.clip()
    for (let s = 30; s < 112; s += 4) strip(-40, 42, 'rgba(150,180,95,.16)', s, s + 2)
    pen.restore()
  }
  for (let u = LEFT; u < RIGHT; u += 4) if (Math.abs(u) > MOUTH) shade(pen, u, FRONT + 0.4, 3.4, 0.3)
}
