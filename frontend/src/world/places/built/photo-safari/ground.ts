import { CatmullRomCurve3, Vector3 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { smooth } from '../../kit/noise'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import { CAR, DOOR, FIRE, from, KOPJE, POOL, TENT, TENTS, TREE } from './measures'

/** Smooth chance over the plan, 0 to 1. */
export function drift(u: number, v: number) {
  const cell = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n) }
  const [i, j] = [Math.floor(u), Math.floor(v)]
  const [s, t] = [u - i, v - j].map((x) => x * x * (3 - 2 * x))
  return (cell(i, j) * (1 - s) + cell(i + 1, j) * s) * (1 - t) + (cell(i, j + 1) * (1 - s) + cell(i + 1, j + 1) * s) * t
}

/** The way the car came, and the way the track goes on, round the tree and past the water. */
const way = new CatmullRomCurve3(([from(KOPJE, 62, 205), [4, 62], [-3, 37], CAR.at, from(CAR.at, 15, CAR.towards - 12), [-43, 15], [-78, 20], [-150, 8]] as Spot[]).map(([u, v]) => new Vector3(u, 0, v)), false, 'centripetal')
export const TRACK: Spot[] = way.getSpacedPoints(110).map(({ x, z }): Spot => [x, z])
/** Half the way between its two ruts. */
const RUT = 0.8

function offTrack(u: number, v: number) {
  let least = Infinity
  for (let i = 1; i < TRACK.length; i++) {
    const [[a, b], [c, d]] = [TRACK[i - 1], TRACK[i]]
    const t = Math.min(1, Math.max(0, ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
    least = Math.min(least, Math.hypot(u - a - (c - a) * t, v - b - (d - b) * t))
  }
  return least
}
/** How far a spot lies outside a box that is turned to a direction of the compass: half its width and its depth each way. */
function offBox(u: number, v: number, [a, b]: Spot, towards: number, wide: number, deep: number) {
  const [x, y] = from([0, 0], 1, towards)
  const [along, aside] = [Math.abs((u - a) * x + (v - b) * y), Math.abs((u - a) * y - (v - b) * x)]
  return Math.hypot(Math.max(0, along - deep), Math.max(0, aside - wide))
}
/** How far from its middle to the edge of the water: 1 is the edge, which bays in and out a little. */
export const offPool = (u: number, v: number) => {
  const [p, q] = [(u - POOL.at[0]) / POOL.wide, (v - POOL.at[1]) / POOL.deep]
  return Math.hypot(p, q) / (1 + 0.1 * Math.sin(Math.atan2(q, p) * 3 + 1) + 0.05 * Math.sin(Math.atan2(q, p) * 7))
}
/** The trodden rim of the waterhole above its water: dented and humped, so that the water bays into it and stands in puddles. */
const mud = (u: number, v: number, pool: number) => (pool < 1 ? (pool - 1) * 0.6 : Math.min(pool - 1, 0.35) * 0.34)
  + ((drift(u / 1.5 + 3, v / 1.5) - 0.5) * 0.22 + (drift(u / 0.7, v / 0.7 + 8) - 0.5) * 0.06) * smooth(0.7, 0.95, pool) * (1 - smooth(1.3, 1.7, pool))
/** How high somebody stands who comes to drink. */
export function atPool(at: (u: number, v: number) => number, u: number, v: number) {
  const pool = offPool(u, v)
  const land = at(u, v)
  if (pool > 1.75) return land
  const rim = at(...POOL.at) + 0.57 + mud(u, v, pool)
  return Math.max(land + (pool > 0.9 ? 0.02 : -1), rim + (land + 0.02 - rim) * smooth(1.25, 1.7, pool))
}
/** The ways of the animals: all of them lead to the water, and bend round whatever was once in the way. */
const wander = (start: Spot, towards: number, long: number, bend: number, wave: number): Spot[] => {
  const line = [start]
  for (let i = 1; i < long / 5; i++) line.push(from(line[i - 1], 5, towards + bend * Math.sin(i * 5 / wave) + 9 * Math.sin(i * 1.3)))
  return line
}
export const PATHS: Spot[][] = [
  wander(from(POOL.at, 11, 150), 112, 250, 34, 26), wander(from(POOL.at, 10, 8), 22, 330, 30, 48), wander(from(POOL.at, 11, 205), 222, 360, 28, 60),
  wander(from(POOL.at, 12, 262), 268, 420, 24, 52), wander(from(POOL.at, 12, 318), 322, 340, 32, 66), wander(from(KOPJE, 46, 62), 292, 210, 26, 44),
]
/** Metres to the nearest of them, as far as they matter to the grass. */
function offPaths(u: number, v: number) {
  let least = 9
  for (const line of PATHS) for (const [a, b] of line) if (Math.abs(a - u) < least + 3 && Math.abs(b - v) < least + 3) least = Math.min(least, Math.max(0, Math.hypot(a - u, b - v) ** 2 - 6.25) ** 0.5)
  return least
}
/** Where nothing grows, and where rain stands longest and the grass is thick and dark: 0 to 1. */
/** By the kopje grass stands thick, as all the rain of the rocks runs there. */
const wetFoot = (u: number, v: number) => 1 - smooth(13, 25, Math.hypot(u - KOPJE[0], v - KOPJE[1]))
export const bare = (u: number, v: number) => (1 - wetFoot(u, v)) * smooth(0.6, 0.74, drift(u / 15 + 31, v / 15 + 4) * 0.65 + drift(u / 5, v / 5 + 60) * 0.35)
export const lush = (u: number, v: number) => Math.max(0.5 * wetFoot(u, v), smooth(0.42, 0.74, drift(u / 36 + 12, v / 36 + 50) * 0.7 + drift(u / 11 + 5, v / 11) * 0.3))

/** How high the grass stands at a spot beside the usual: nothing where feet, wheels and fire have been, short round the camp. */
export function grown(u: number, v: number): number {
  const tent = offBox(u, v, TENT.at, TENT.towards, 3.6, 6.4)
  const car = offBox(u, v, CAR.at, CAR.towards, 1, 2.7)
  const fire = Math.hypot(u - FIRE[0], v - FIRE[1])
  const rut = Math.abs(offTrack(u, v) - RUT)
  const pool = offPool(u, v)
  if (tent < 0.1 || car < 0.1 || fire < 2.9 || rut < 0.3 || pool < 1.24 || Math.hypot(u - TREE[0], v - TREE[1]) < 1.1 || TENTS.some(({ at, towards }) => offBox(u, v, at, towards, 2.9, 4.4) < 0.1)) return 0
  const worn = Math.min(smooth(0, 4.5, tent) * 0.75 + 0.25, smooth(2.9, 7, fire) * 0.8 + 0.2, smooth(1.2, 1.75, pool) * 0.8 + 0.2, smooth(0.3, 1.3, rut) * 0.45 + 0.55, smooth(0, 1.5, car) * 0.5 + 0.5)
  const path = offPaths(u, v)
  if (path < 0.35) return 0
  const open = smooth(16, 30, Math.hypot(u, v)) // the camp itself stands in even grass
  return worn * (0.4 + 0.6 * smooth(0.35, 1.6, path)) * (1 - 0.92 * open * bare(u, v)) * (0.72 + 0.6 * drift(u / 5 + 9, v / 5)) * (1 + open * (0.42 * lush(u, v) - 0.14))
}

const [STRAW, OLIVE, SAND, MUD] = ['178,148,88', '126,120,66', '176,140,98', '116,96,74']
/** Sandy soil between tussocks of straw, the ruts, the trodden ring round the fire, and the mud of the waterhole. */
export function paintGround(pen: Pen) {
  const random = chance(77)
  const blot = (u: number, v: number, r: number, colour: string, cover: number, squeeze = 0.7) => {
    pen.fillStyle = `rgba(${colour},${cover})`
    pen.beginPath()
    pen.ellipse(u, v, r, r * squeeze, random() * 3, 0, 7)
    pen.fill()
  }
  const soft = (u: number, v: number, r: number, colour: string, cover: number) => {
    const fade = pen.createRadialGradient(u, v, r * 0.2, u, v, r)
    fade.addColorStop(0, `rgba(${colour},${cover})`)
    fade.addColorStop(1, `rgba(${colour},0)`)
    pen.fillStyle = fade
    pen.fillRect(u - r, v - r, r * 2, r * 2)
  }
  pen.fillStyle = 'rgb(170,145,88)'
  pen.fillRect(-200, -200, 400, 400)
  for (let i = 0; i < 900; i++) soft((random() - 0.5) * 300, (random() - 0.5) * 300, 4 + random() * 14, random() < 0.5 ? OLIVE : random() < 0.6 ? SAND : STRAW, 0.22)
  for (let u = -142; u < 92; u += 3) for (let v = -112; v < 122; v += 3) { // dark hollows, and bare earth
    const open = smooth(16, 30, Math.hypot(u, v))
    if (lush(u, v) > 0.1) soft(u, v, 4.2, '84,88,38', 0.5 * open * lush(u, v))
    if (bare(u, v) > 0.1) soft(u, v, 3.4, '196,166,124', 0.66 * open * bare(u, v))
  }
  for (let i = 0; i < 19000; i++) { // tussocks, each with its own small shade
    const [u, v, r] = [(random() - 0.5) * 250, (random() - 0.5) * 250, 0.1 + random() ** 2 * 0.42]
    if (grown(u, v) < 0.5) continue
    blot(u + 0.14, v + 0.05, r, '92,76,48', 0.16)
    blot(u, v, r, random() < 0.4 ? OLIVE : STRAW, 0.3)
  }
  pen.lineCap = pen.lineJoin = 'round'
  for (const [wide, cover] of [[0.75, 0.3], [0.45, 0.5], [0.26, 0.55]] as const) for (const side of [-RUT, RUT]) {
    pen.beginPath()
    TRACK.forEach(([u, v], i) => {
      const [a, b] = [TRACK[Math.max(0, i - 1)], TRACK[Math.min(TRACK.length - 1, i + 1)]]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      const [p, q] = [u - (b[1] - a[1]) / long * side, v + (b[0] - a[0]) / long * side]
      if (i) pen.lineTo(p, q)
      else pen.moveTo(p, q)
    })
    pen.strokeStyle = `rgba(190,158,116,${cover})`
    pen.lineWidth = wide
    pen.stroke()
  }
  for (const [wide, cover] of [[1.5, 0.22], [0.8, 0.4], [0.4, 0.5]] as const) for (const line of PATHS) {
    pen.beginPath()
    for (const [u, v] of line) pen.lineTo(u, v)
    pen.strokeStyle = `rgba(194,164,122,${cover})`
    pen.lineWidth = wide
    pen.stroke()
  }
  soft(...FIRE, 5.5, '170,142,106', 1)
  soft(...FIRE, 1.1, '44,38,34', 0.9)
  soft(...from(TENT.at, 8.6, TENT.towards), 4.6, '170,142,106', 0.9)
  soft(...DOOR, 3, '170,142,106', 0.5)
  // the trodden mud, darker and wetter towards the water
  for (const [far, colour, cover] of [[1.5, '150,124,92', 0.6], [1.32, MUD, 0.75], [1.14, '88,72,56', 0.8]] as const) {
    pen.beginPath()
    for (let i = 0; i <= 90; i++) {
      const a = i / 90 * Math.PI * 2
      const far_ = far / offPool(POOL.at[0] + Math.cos(a) * POOL.wide, POOL.at[1] + Math.sin(a) * POOL.deep) * (1 + 0.05 * Math.sin(a * 11))
      pen.lineTo(POOL.at[0] + Math.cos(a) * POOL.wide * far_, POOL.at[1] + Math.sin(a) * POOL.deep * far_)
    }
    pen.fillStyle = `rgba(${colour},${cover})`
    pen.fill()
  }
  for (let i = 0; i < 1500; i++) { // the prints of feet
    const [a, far] = [random() * 6.283, 1.02 + random() * 0.45]
    blot(POOL.at[0] + Math.cos(a) * POOL.wide * far, POOL.at[1] + Math.sin(a) * POOL.deep * far, 0.07 + random() * 0.12, '66,54,42', 0.5)
  }
  // where the sky does not reach
  shade(pen, ...TREE, 7.5, 0.3)
  shade(pen, ...TREE, 1.6, 0.45)
  for (const ahead of [-1.7, 0, 1.7]) shade(pen, ...from(CAR.at, ahead, CAR.towards), 1.9, 0.6)
  for (const ahead of [-4, 0, 4]) shade(pen, ...from(TENT.at, ahead, TENT.towards), 5, 0.5)
  for (const { at } of TENTS) shade(pen, ...at, 6, 0.5)
  shade(pen, ...KOPJE, 15, 0.5)
}
