import type { Pen } from '../../kit/land/plan'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import type { Spot } from '../../kit/building/Faces'
import { BARN, BEDS, EAST_ROAD, FRAME, HENS, laneAt, northRoadAt, PADDOCK, POND, southRoadAt, TABLE, TUNNEL } from './measures'
import { MOWN } from './trodden'

const [GRASS, LUSH, DRY, EARTH, MUD, GRAVEL] = ['#67793a', '#5b7a34', '#8b8a4c', '#937f50', '#6b5b3c', '#a8976f']

/** The farm's ground as feet and wheels have left it: grass only where nobody walks. */
export function paint(pen: Pen, { size }: { size: number }) {
  const random = chance(404)
  const fine = size > 2000
  const wild = (reach: number) => (random() - 0.5) * 2 * reach
  const hex = (colour: string, alpha: number) => `${colour}${Math.round(Math.min(1, alpha) * 255).toString(16).padStart(2, '0')}`
  /** A soft patch without an edge. */
  const blob = (u: number, v: number, r: number, colour: string, alpha: number) => {
    const fade = pen.createRadialGradient(u, v, r * 0.25, u, v, r)
    fade.addColorStop(0, hex(colour, alpha))
    fade.addColorStop(1, hex(colour, 0))
    pen.fillStyle = fade
    pen.fillRect(u - r, v - r, r * 2, r * 2)
  }
  /** Many of them over a box, so that its edge is ragged. */
  const worn = ([u0, v0, u1, v1]: readonly [number, number, number, number], colour: string, alpha: number, r: number, thick = 1) => {
    const n = Math.round((u1 - u0) * (v1 - v0) / (r * r) * 2.2 * thick)
    for (let i = 0; i < n; i++) blob(u0 + random() * (u1 - u0), v0 + random() * (v1 - v0), r * (0.55 + random() * 0.8), colour, alpha)
  }
  const specks = ([u0, v0, u1, v1]: readonly [number, number, number, number], colours: readonly string[], n: number, r: number, long = 1, alpha = 0.7) => {
    for (let i = 0; i < n * (fine ? 1 : 0.35); i++) {
      pen.fillStyle = hex(colours[Math.floor(random() * colours.length)], alpha * (0.5 + random() * 0.5))
      pen.beginPath()
      const s = r * (0.5 + random()) * (fine ? 1 : 1.7)
      pen.ellipse(u0 + random() * (u1 - u0), v0 + random() * (v1 - v0), s * long, s, random() * 3.14, 0, 6.2832)
      pen.fill()
    }
  }
  const trail = (line: readonly Spot[], colour: string, alpha: number, r: number) => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [[a, b], [c, d]] = [line[i], line[i + 1]]
      const n = Math.ceil(Math.hypot(c - a, d - b) / (r * 0.42))
      for (let j = 0; j < n; j++) blob(a + (c - a) * j / n + wild(r * 0.16), b + (d - b) * j / n + wild(r * 0.16), r * (0.85 + random() * 0.3), colour, alpha)
    }
  }

  // the whole plot is grass first, up to the pavements round it
  pen.beginPath()
  const edge: Spot[] = [[-62, northRoadAt(-62) + 9], [EAST_ROAD - 7, northRoadAt(EAST_ROAD - 7) + 9], [EAST_ROAD - 7, southRoadAt(EAST_ROAD - 7) - 7], [-62, southRoadAt(-62) - 7]]
  edge.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
  pen.closePath()
  pen.fillStyle = GRASS
  pen.fill()
  pen.save()
  pen.clip()
  const all = [-62, -76, 56, 78] as const
  worn(all, LUSH, 0.3, 7, 0.9)
  worn(all, DRY, 0.24, 5, 0.9)
  worn(all, '#4f6a30', 0.25, 2.6, 0.35)
  specks(all, ['#55682d', '#7f8f46', '#9a9655', '#4a5f2a'], 7000, 0.16, 1.5, 0.5)
  // hay cut in the north, grazed short
  for (let i = 0; i < 16; i++) trail([[-14 + i * 3, -52 + i], [-11 + i * 3, -27]], '#7f9146', 0.05, 2)

  // the yard: earth trodden hard, and darker where the goats are. What lies on it is drawn by trodden.ts
  for (const [box, r] of [[[-19.5, -19, 12, 18], 3], [[14, -8, 27, 18], 2.4]] as const) worn(box, EARTH, 0.42, r, 1.5)
  const { west, east, north, south } = PADDOCK
  worn([west + 1.2, north + 1.2, east - 1.2, south - 1.2], MUD, 0.3, 2.4, 1.3)
  // what was trodden less has kept a little green: round the feet of fences and walls
  for (let i = 0; i < 130; i++) {
    const t = random() * 4
    const [u, v] = t < 1 ? [west - 0.3, north + t * 18] : t < 2 ? [west + (t - 1) * 22, south + 0.3] : t < 3 ? [laneAt(t * 30 - 86) + 3.3, t * 30 - 86] : [BARN.west + (t - 3) * 14, BARN.north - 0.5]
    blob(u + wild(0.3), v + wild(0.3), 0.5 + random() * 0.8, random() < 0.5 ? '#6f7f3a' : '#587032', 0.5)
  }
  // the lane: gravel, two bare wheel tracks, and grass down its middle
  const lane = (off: number): Spot[] => Array.from({ length: 16 }, (_, i): Spot => [laneAt(-62 + i * 9) + off, -62 + i * 9])
  trail(lane(0), GRAVEL, 0.5, 3.1)
  for (const s of [-1, 1]) trail(lane(s * 0.85), '#bda97c', 0.3, 0.6)
  trail(lane(0), '#77803f', 0.2, 0.6)
  // the path through the meadow, mown in two swathes
  for (const [off, colour] of [[-0.42, '#8a9a4c'], [0.42, '#74883c']] as const) trail(MOWN.map(([u, v]): Spot => [u - off * 0.45, v + off * 0.9]), colour, 0.42, 0.62)
  trail([[-12, 19], [14, 20.5], [16, 21], [29, 21]], EARTH, 0.28, 1.6)
  trail([[29, 21], [29, -8], [22, -9]], EARTH, 0.28, 1.5)
  trail([[29, 12], [46, 12], [56, 11]], GRAVEL, 0.35, 2.2)
  specks([-36, -60, -14, 74], ['#c3b79f', '#857762', '#d2c8b2'], 1600, 0.055, 1.2, 0.5)
  // chips of wood between the beds
  worn([BEDS.west - 1.5, BEDS.north - 1.5, BEDS.west + 2 * BEDS.wide + 3.6, BEDS.north + 3 * BEDS.long + 2 * BEDS.path + 1.4], '#a98d58', 0.5, 1.1, 1.4)

  // dug soil in the south, in strips
  for (let i = 0; i < 7; i++) worn([-6.4 + i * 5.4, 26.4, -1.8 + i * 5.4, 41.5], '#4a392c', 0.5, 0.8, 1.2)
  for (let i = 0; i < 8; i++) trail([[-7 + i * 5.4, 26], [-7 + i * 5.4, 42]], '#8a7a52', 0.25, 0.5)
  // rows of green in them, for whoever looks down from above
  for (let i = 0; i < 7; i++) for (let row = 0; row < 7; row++) for (let n = 0; n < 24; n++) blob(-5.9 + i * 5.4 + row * 0.6 + wild(0.06), 27 + n * 0.59 + wild(0.1), 0.3, ['#6f9040', '#6f8f74', '#6a5a3c', '#4f7a34', '#6f8f74', '#7f9a44', '#55783a'][i], 0.6)
  // mud about the pond
  const [pu, pv] = POND.at
  for (let i = 0; i < 90; i++) {
    const a = i / 90 * 6.283
    blob(pu + Math.cos(a) * (POND.wide + 0.5) + wild(0.3), pv + Math.sin(a) * (POND.deep + 0.5) + wild(0.3), 0.6 + random() * 0.4, '#5a4a36', 0.28)
  }

  // soft dark where things stand on the ground
  const foot = (u: number, v: number, wide: number, deep: number, dark = 0.16) => { for (const grow of [0.9, 0.55, 0.25]) { pen.fillStyle = `rgba(24,20,16,${dark})`; pen.fillRect(u - grow, v - grow, wide + grow * 2, deep + grow * 2) } }
  foot(BARN.west, BARN.north, 14, 10)
  for (let i = 0; i < 6; i++) foot(BEDS.west + (i % 2) * 4.6, BEDS.north + Math.floor(i / 2) * 6.4, BEDS.wide, BEDS.long, 0.13)
  foot(TUNNEL.at[0] - 2.8, TUNNEL.at[1] - 6.5, 5.6, 13, 0.08)
  foot(27.6, 1.6, 24, 8)
  foot(48, 12.2, 11, 21)
  shade(pen, ...FRAME.at, 2.6, 0.5)
  shade(pen, ...HENS, 1.8, 0.5)
  shade(pen, ...TABLE, 3, 0.4)
  pen.restore()

  // the crossing on the road in the north: seven white bars, and studs on either side
  pen.save()
  const [zu, zv] = [-16, northRoadAt(-16)]
  pen.translate(zu, zv)
  pen.rotate(20 * Math.PI / 180)
  pen.fillStyle = '#d9d5ca'
  for (let i = 0; i < 9; i++) pen.fillRect(-1.5, -5.6 + i * 1.32, 3, 0.66)
  pen.restore()
}
