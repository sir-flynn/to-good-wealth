import { BoxGeometry, Color } from 'three'
import type { Point, Spot } from '../../kit/building/Faces'
import { rail } from '../../kit/building/classical'
import { offset } from '../../kit/building/Kit'
import { GLAZING } from '../../kit/building/Walls'
import type { Pen } from '../../kit/land/plan'
import { alongLine } from '../../kit/land/rows'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { fromGeometry, shapeOf, values } from '../../kit/shape'
import { shade } from '../../plain/paint'
import { rect } from '../curves'
import type { Work } from '../kind'
import { dry } from './burn'
import { cloth } from './cloths'
import { burnAt, onGreen, turf } from './links'
import { sides } from './masonry'
import { ARRIVAL, BURN, LANE, NEAR, NEXT_PIN, NORTH, PIN, RED, SOUTH, STREETS, TEE, TERRACE, WEST } from './measures'

const IRON = '#1b1d1f'
const [ENDS, TOP] = [[-20.4, 20.4], 0.07]

/** The terrace before the house with its benches, and steps down the bank to the first tee. */
function terrace({ k, lamps }: Work) {
  k.group = 'own terrace'
  k.box('slabs', [TERRACE, -1.4, ENDS[0]], [WEST + 0.6, TOP, ENDS[1]], '#a59a86')
  k.box('ashlar', [TERRACE - 0.16, -1.2, ENDS[0]], [TERRACE + 0.24, TOP + 0.1, ENDS[1]], '#b3a487')
  const steps = -9.4
  for (const [a, b] of [[ENDS[1], steps + 1.1], [steps - 1.1, ENDS[0]]]) rail(k, [[TERRACE + 0.05, a], [TERRACE + 0.05, b]], TOP + 0.1, 0.95, IRON)
  const low = turf(TERRACE - 4.4, steps)
  const n = Math.round(-low / 0.15)
  for (let i = 0; i < n; i++) k.box('slabs', [TERRACE - 0.16 - (i + 1) * 0.4, low - 0.6, steps - 1], [TERRACE - 0.16 - i * 0.4, TOP + low * (i + 1) / n, steps + 1], '#a99d88')
  for (const v of [-14.6, -5.4, 9.4, 14.2]) bench(k, [WEST - 1.1, v])
  for (const v of [-18.6, 8.2, 18.8]) {
    k.lathe('iron', TERRACE + 0.6, v, [[0.15, TOP], [0.14, 0.5], [0.06, 0.66], [0.045, 2.9], [0.12, 3]], IRON, 7)
    lamps.push({ u: TERRACE + 0.6, v, y: 3.24, round: false })
  }
}

/** A dark slatted bench that looks west. */
function bench(k: Work['k'], [u, v]: Spot) {
  const [L, wood] = [0.95, '#3d2c20']
  for (let i = 0; i < 4; i++) k.box('boards', [u - 0.5 + i * 0.125, 0.5, v - L], [u - 0.4 + i * 0.125, 0.55, v + L], wood, '')
  for (let i = 0; i < 3; i++) k.box('boards', [u + 0.04 + i * 0.03, 0.66 + i * 0.13, v - L], [u + 0.08 + i * 0.03, 0.75 + i * 0.13, v + L], wood, '')
  for (const s of [-L + 0.06, L - 0.14]) for (const [a, h] of [[-0.48, 0.74], [0.04, 1.02]]) k.box('boards', [u + a, TOP, v + s], [u + a + 0.07, h, v + s + 0.08], wood)
}

/** The starter's hut on the first tee, white under a roof of stone, and the flag of Scotland on its tall pole. */
function tee({ k, at, to }: Work) {
  k.group = 'own tee'
  const [u0, v0, u1, v1] = [-25.4, -27.6, -21.6, -23.8]
  const y = Math.max(...[[u0, v0], [u1, v1], [u0, v1], [u1, v0]].map(([u, v]) => turf(u, v)))
  const eaves = rect(u0, v0, u1, v1)
  for (const [i, W] of sides(eaves).entries()) k.front('stucco', W, y - 1.4, y + 2.5, i === 3 ? [{ s: 1.9, w: 1.5, y0: y + 0.95, y1: y + 2.05, nx: 3, ny: 2, sill: true }] : i === 1 ? [{ s: 1.9, w: 0.9, y0: y + 0.05, y1: y + 2.1, type: GLAZING.timber, nx: 1, ny: 1, sill: false, dark: true }] : [], '#dedacd')
  k.sweep('slate', eaves, [[0, y + 2.4], [0.42, y + 2.42], [0.42, y + 2.54], [-1.9, y + 4.1]], '#77736a')
  k.lathe('ashlar', (u0 + u1) / 2, (v0 + v1) / 2, [[0.16, y + 4.02], [0.2, y + 4.3], [0, y + 4.5]], '#b3a487', 6)
  const pole: Spot = [6.6, 20]
  const foot = at(...pole)
  k.lathe('white', ...pole, [[0.3, foot - 2], [0.3, foot + 0.3], [0.1, foot + 0.4], [0.05, foot + 13.6], [0.13, foot + 13.7], [0, foot + 13.9]], '#e4e0d6', 8)
  to.crowd(to.shape('saltire', () => cloth(3.4, 2.1)), [{ at: [pole[0], foot + 12.3, pole[1]], turn: -0.35 }], { name: 'own flag', frame: 'building', finish: 'saltire', casts: true })
  for (const [u, v] of [[TEE[2] - 4, TEE[1] + 2.4], [TEE[2] - 4, TEE[3] - 2.4]]) k.lathe('gloss', u, v, [[0, turf(u, v)], [0.1, turf(u, v) + 0.08], [0, turf(u, v) + 0.2]], '#f0ede2', 6)
}

/** The holes of the last green and the first: plain red flags, standing out from the west. */
function holes({ k, to }: Work) {
  k.group = 'own hole'
  const cloths = [PIN, NEXT_PIN].map(([u, v], i): Stand => {
    const y = turf(u, v)
    k.lathe('white', u, v, [[0.022, y - 0.1], [0.018, y + 2.2], [0, y + 2.22]], '#ece5c9', 6)
    return { at: [u, y + 1.93, v], turn: 0.5 - i * 0.2 }
  })
  to.crowd(to.shape('pin flag', () => cloth(0.74, 0.5)), cloths, { name: 'own pin', frame: 'building', finish: 'redFlag', casts: true })
}

/** White posts with one white rail and green laths crossed below it. */
function rails({ k, to, detail }: Work) {
  const lines: Spot[][] = [
    [[-17.6, 25.5], [-17.6, 74.6], [-188, 74.6]],
    [[-24, -29.5], [-46, -29.5]], [[-68, 1.5], [-68, -18]], [[-96, -25], [-190, -33]],
  ]
  const posts: Stand[] = []
  k.group = 'own rails'
  for (const line of lines) line.slice(1).forEach((b, i) => {
    const a = line[i]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.round(long / 2)
    const spot = (j: number): Spot => [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]
    const [p, q] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
    for (let j = 0; j <= n; j++) {
      const [u, v] = spot(j)
      posts.push({ at: [u, turf(u, v) - 0.1, v], turn: Math.atan2(p, q) })
      if (j === n) continue
      const [s, t] = spot(j + 1)
      const [y0, y1] = [turf(u, v), turf(s, t)]
      const strip = (h0: number, h1: number, g0: number, g1: number, colour: string, finish = 'iron', out = 0) => {
        const [x, z] = [p * out, q * out]
        k.quad(finish, [u + x, y0 + h0, v + z], [s + x, y1 + g0, t + z], [s + x, y1 + g1, t + z], [u + x, y0 + h1, v + z], colour)
      }
      for (const out of [-0.035, 0.035]) strip(0.86, 0.96, 0.86, 0.96, '#e6e3d8', 'iron', out)
      const c = (x: number, h: number, z: number, d: number): Point => [x + p * d, h, z + q * d]
      k.quad('iron', c(u, y0 + 0.96, v, 0.035), c(s, y1 + 0.96, t, 0.035), c(s, y1 + 0.96, t, -0.035), c(u, y0 + 0.96, v, -0.035), '#e6e3d8')
      if (!detail.mouldings) continue
      strip(0.12, 0.17, 0.74, 0.79, '#3d5a3c')
      strip(0.74, 0.79, 0.12, 0.17, '#3d5a3c')
    }
  })
  // a low edging of stone where the turf ends and the pavement begins
  alongLine(k, 'concrete', [-17.2, 24, -17.2, 76.7, -188, 76.7], (u, v) => turf(Math.min(u, TERRACE), Math.min(v, 76.6)), { high: 0.1, thick: 0.18, foot: 0.7, step: detail.mouldings ? 4 : 12, colour: '#a39a88' })
  to.crowd(to.shape('rail post', () => fromGeometry(new BoxGeometry(0.1, 1.14, 0.1).translate(0, 0.57, 0), ['position', 'normal'])), posts.map((each) => ({ ...each, colour: new Color('#dedbd0') })), { name: 'own posts', frame: 'building', finish: 'plain', casts: detail.mouldings, receives: true })
}

/** A tuft of long grass: blades that bend outwards, pale at their tips. Its normals point up, so that it is lit as turf is. */
function grassy(n: number) {
  const random = chance(61)
  const [position, normal, color]: number[][] = [[], [], []]
  const [root, tip] = [new Color('#66703e'), new Color('#c4bb84')]
  for (let i = 0; i < n; i++) {
    const [a, r, h] = [i * 2.4, Math.sqrt(random()) * 0.24, 0.55 + random() * 0.45]
    const [x, z, out, w] = [Math.sin(a) * r, Math.cos(a) * r, 0.1 + random() * 0.3, 0.007 + random() * 0.007]
    const at = (t: number, side: number) => [x + Math.sin(a) * out * t * t + Math.cos(a) * side * w * (1 - t * 0.7), h * t, z + Math.cos(a) * out * t * t - Math.sin(a) * side * w * (1 - t * 0.7)]
    for (const [t, side] of [[0, -1], [0, 1], [0.6, 1], [0, -1], [0.6, 1], [0.6, -1], [0.6, -1], [0.6, 1], [1, 0]]) {
      position.push(...at(t, side))
      normal.push(Math.sin(a) * 0.35, 0.87, Math.cos(a) * 0.35)
      const { r: red, g, b } = root.clone().lerp(tip, t * (0.7 + random() * 0.3))
      color.push(red, g, b)
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** Marram in the corners of the rails, along the burn, and wild on the edges of the links. */
function tufts({ to, detail, whole }: Work) {
  const random = chance(62)
  const share = detail.corners ? 1 : whole ? 0.6 : detail.shadows ? 0.28 : 0.045
  const spots: Spot[] = []
  const few = (n: number, from: Spot, spread: number) => { for (let i = 0; i < n * share; i++) spots.push([from[0] + (random() - 0.5) * spread, from[1] + (random() - 0.5) * spread]) }
  few(34, [-18.4, 73.8], 2.6)
  few(20, [-187, 74.2], 2.4)
  few(18, [-68.4, 1.5], 2)
  few(18, [-68.4, -18.4], 2.4)
  for (let i = 0; i < 240 * share; i++) { // both sides of the burn, thicker where nobody walks
    const v = -58 + random() * 166
    const side = random() < 0.5 ? -1 : 1
    spots.push([burnAt(v) + side * (BURN + 2.1 + random() * 1.6), v])
  }
  for (let i = 0; i < 1500 * share; i++) {
    const u = -405 + random() * 375
    spots.push([u, -50 - random() * 52])
  }
  for (let i = 0; i < 200 * share; i++) spots.push([-338 - random() * 60, -48 + random() * 150])
  const stands = spots.map(([u, v]): Spot => [u, v]).filter(([u, v]) => dry(u, v) > 0.5 && Math.hypot(u - NEAR.from[0], v - NEAR.from[2]) > 9 && Math.hypot(u - ARRIVAL.from[0], v - ARRIVAL.from[2]) > 36 && onGreen(u, v) > 1.1).map(([u, v]): Stand => {
    const light = 0.8 + random() * 0.35
    return { at: [u, turf(u, v) - 0.03, v], turn: random() * 6.3, size: [1 + random() * 0.9, 0.6 + random() * 0.6, 1 + random() * 0.9], colour: new Color(light, light, light * (0.85 + random() * 0.2)) }
  })
  to.crowd(to.shape('marram', () => grassy(whole ? 13 : 9)), stands, { name: 'marram', frame: 'building', finish: 'blades', receives: true })
}

/** Short dry blades before whoever arrives, thickest where the lens is nearest: the turf is a picture of grass, and here one is near enough to see it. */
function nap({ to, whole, detail }: Work) {
  const random = chance(63)
  const [position, normal, color]: number[][] = [[], [], []]
  const [green, straw] = [new Color('#8a9c4a'), new Color('#cdbd80')]
  for (let i = 0; i < (detail.corners ? 22 : whole ? 18 : 11); i++) {
    const [a, r, h, w] = [random() * 6.3, Math.sqrt(random()) * 0.26, 0.03 + random() * 0.05, 0.0045 + random() * 0.003]
    const [x, z] = [Math.sin(a * 7) * r, Math.cos(a * 7) * r]
    const tone = green.clone().lerp(straw, random() ** 1.4)
    const [fall, way] = [0.01 + random() * 0.05, random() * 6.3]
    for (const [s, t] of [[-1, 0], [1, 0], [0, 1]]) {
      position.push(x + Math.cos(a) * s * w + Math.sin(way) * t * fall, h * t - 0.004, z - Math.sin(a) * s * w + Math.cos(way) * t * fall)
      normal.push(0, 1, 0)
      const dark = 0.62 + 0.38 * t
      color.push(tone.r * dark, tone.g * dark, tone.b * dark)
    }
  }
  const stands: Stand[] = []
  const { from, to: aim } = ARRIVAL
  const strew = (many: number, [eu, ev]: Spot, [au, av]: Spot, spread: number, [near, far]: Spot, grown = 1) => {
    const ahead = Math.atan2(au - eu, av - ev)
    for (let i = 0; i < many; i++) {
      const [turn, away] = [ahead + (random() - 0.5) * spread, near + random() ** 1.5 * (far - near)]
      const [u, v] = [eu + Math.sin(turn) * away, ev + Math.cos(turn) * away]
      if (onGreen(u, v) < 1.12 || dry(u, v) < 0.5) continue
      const light = 0.85 + random() * 0.3
      stands.push({ at: [u, turf(u, v) + 0.03, v], turn: random() * 6.3, size: (0.75 + random() * 0.7) * grown, colour: new Color(light, light, light) })
    }
  }
  strew(detail.corners ? 3600 : whole ? 2300 : detail.shadows ? 1600 : 320, [from[0], from[2]], [aim[0], aim[2]], whole ? 0.64 : 0.5, [12, whole ? 46 : 34])
  if (detail.corners) strew(1100, [from[0], from[2]], [aim[0], aim[2]], 0.6, [46, 120], 2)
  if (whole) strew(detail.corners ? 900 : 500, [NEAR.from[0], NEAR.from[2]], [NEAR.to[0], NEAR.to[2]], 1.3, [4, 16])
  to.crowd(to.shape('nap', () => shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })), stands, { name: 'flowers nap', frame: 'building', finish: 'blades', receives: true, spare: 'detail' })
}

/** Kerbs along the streets, lamps on posts, and the cars that wait by the red building. */
function streets(work: Work) {
  const { k, at, lamps, cars, whole } = work
  if (whole) {
    k.group = 'own kerbs'
    for (const { line, wide } of STREETS) for (const side of [-1, 1]) {
      const edge = offset(line, side * wide / 2, false).filter(([u, v]) => Math.abs(u) < 190 && v < 130)
      const open = edge.flatMap((b, i) => (i ? [[edge[i - 1], b]] : []))
      for (const [a, b] of open) alongLine(k, 'concrete', [...a, ...b].map(Number), at, { high: 0.13, thick: 0.16, step: 5, foot: 0.3, colour: '#9c968a' })
    }
  }
  k.group = 'own lamp posts'
  const spots: Spot[] = [[-5.8, 74], [-5.8, 52], [-5.2, 33], ...[-28, -58, -88, -118, -148, -178].map((u): Spot => [u, LANE - 3.9]), [22, 31], [48, 26.4], [92, 27]]
  for (const [u, v] of spots) {
    const y = at(u, v)
    k.lathe('iron', u, v, [[0.2, y - 0.2], [0.18, y + 0.7], [0.1, y + 0.85], [0.07, y + 1.3], [0.05, y + 4.2], [0.14, y + 4.35]], '#20261f', whole ? 8 : 5)
    lamps.push({ u, v, y: y + 4.6, round: false })
    k.lathe('iron', u, v, [[0.26, y + 4.84], [0.1, y + 5], [0.02, y + 5.16]], '#20261f', 6)
  }
  cars([{ at: [2.6, 24.2], turn: 1.57, colour: '#20242c' }, { at: [-9.6, 21.4], turn: 1.62, colour: '#6f7478' }, { at: [1, 62], turn: 0, colour: '#33475a' }, { at: [1, 69.5], turn: 0, colour: '#8c2f2a' }, ...[-34, -41, -70, -77.5, -92, -128].map((u, i) => ({ at: [u, LANE + 2] as Spot, turn: 1.57, colour: ['#d8d6ce', '#23272e', '#4c5b52', '#9a9c9e', '#2b3c58', '#6b2026'][i] }))])
}

export function grounds(work: Work) {
  terrace(work)
  tee(work)
  holes(work)
  rails(work)
  tufts(work)
  nap(work)
  streets(work)
}
const [GRASS, TAR, WALK] = ['#76893f', '#6b6964', '#aaa08d']
/** The grass beyond the course, streets with their pavements, and the forecourt before the door. */
export function paintGrounds(pen: Pen) {
  const trace = (line: readonly Spot[]) => {
    pen.beginPath()
    line.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
  }
  const box = (u0: number, v0: number, u1: number, v1: number, colour: string) => {
    pen.fillStyle = colour
    pen.fillRect(u0, v0, u1 - u0, v1 - v0)
  }
  box(-190, -112, 110, 74, GRASS)
  box(-190, 74, 110, LANE + 14, '#8f8676')
  box(-190, -130, -14, -88, '#cdbb8f')
  const random = chance(77)
  for (let i = 0; i < 3200; i++) {
    const [u, v, r] = [-190 + random() * 300, -112 + random() * 184, 0.5 + random() * 3.4]
    pen.fillStyle = random() < 0.55 ? 'rgba(190,178,104,.11)' : 'rgba(58,72,26,.09)'
    pen.beginPath()
    pen.ellipse(u, v, r, r * 0.6, random() * 3, 0, 7)
    pen.fill()
  }
  // the red building's own ground, and the court before the clubhouse door
  box(RED.west - 6, RED.north - 7, 62, LANE, WALK)
  box(WEST - 3, SOUTH - 1, 24, SOUTH + 13, '#918a7c')
  box(11, NORTH - 2, 15, SOUTH + 2, WALK)
  pen.lineCap = pen.lineJoin = 'round'
  for (const [extra, colour] of [[5, WALK], [0.5, '#8b867b'], [0, TAR]] as const) for (const { line, wide } of STREETS) {
    trace(line)
    pen.strokeStyle = colour
    pen.lineWidth = wide + extra
    pen.stroke()
  }
  pen.setLineDash([2.4, 3.6])
  pen.lineCap = 'butt'
  for (const { line, wide } of STREETS) if (wide > 5) {
    trace(line)
    pen.strokeStyle = 'rgba(226,222,208,.75)'
    pen.lineWidth = 0.12
    pen.stroke()
  }
  pen.setLineDash([])
  for (let v = NORTH; v < SOUTH; v += 4) shade(pen, 11.4, v, 3.4, 0.3)
  for (let v = RED.north; v < RED.south; v += 4) shade(pen, RED.west, v, 4, 0.3)
  for (let u = RED.west; u < RED.east; u += 4) shade(pen, u, RED.north, 4, 0.3)
  for (let u = -180; u < 24; u += 4) shade(pen, u, LANE + 5.4, 3.4, 0.3)
}
