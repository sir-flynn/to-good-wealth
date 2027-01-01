import { Color, IcosahedronGeometry, Vector3 } from 'three'
import type { Pen } from '../../kit/land/plan'
import { smooth } from '../../kit/noise'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { GOLDEN } from './measures'

// The skin of the hills: dry grass on the crests, brush in the hollows, bare rock where it is steep, and trodden paths. Within a hundred
// metres it is painted on the ground, and beyond that it is a sheet that lies on it, with the same patches, out to the edge of the city.

/** A number that only scatters. Rounded, it would set every tree down somewhere else. */
const SCATTER = 437585453 / 1e4
const whole = (n: number) => { const s = Math.sin(n) * SCATTER; return s - Math.floor(s) }
const corner = (i: number, j: number) => whole(i * 127.1 + j * 311.7)
/** Smooth chance over the ground, from 0 to 1. */
export function drift(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [f, g] = [smooth(0, 1, x - i), smooth(0, 1, y - j)]
  return (corner(i, j) * (1 - f) + corner(i + 1, j) * f) * (1 - g) + (corner(i, j + 1) * (1 - f) + corner(i + 1, j + 1) * f) * g
}
/** How thickly brush grows at a spot, 0 to 1: in long patches that run down the slope, closed in the middle and frayed at their edges. */
export const brush = (u: number, v: number) => smooth(0.4, 0.66, 0.13 * Math.max(smooth(150, 60, Math.hypot(u, v)), smooth(40, 120, v)) +  drift(u / 46 + 3.1, v / 74 + 7.7) * 0.62 + drift(u / 17 + v / 60, v / 25) * 0.38)

const along = (n: number, spot: (t: number) => readonly [number, number]) => Array.from({ length: n + 1 }, (_, i) => spot(i / n))
/** The paths: how wide, and where they go. They wind, as the hill is steep. */
const TRAILS = [
  { wide: 1.9, line: along(44, (t) => [35 + 66 * t + 15 * Math.sin(t * 15), -31 - 175 * t]) },
  { wide: 1.5, line: along(44, (t) => [-32 - 66 * t + 17 * Math.sin(t * 13 + 1), -34 - 150 * t]) },
  { wide: 1.3, line: along(30, (t) => [-34 - 120 * t, -6 - 26 * t + 13 * Math.sin(t * 9)]) },
  { wide: 1.9, line: along(60, (t) => [-16 + 62 * Math.sin(t * 12.5) * (0.35 + t), 38 + 300 * t]) },
  { wide: 1.5, line: along(36, (t) => [33 + 130 * t, 10 + 70 * t + 17 * Math.sin(t * 11)]) },
] as const

/** How far the painted ground reaches, and the sheet beyond it. */
const [PAINTED, OUT] = [96, 3000]

/** The lay of the land at a spot, as the way it faces. */
function facing(at: Work['at'], u: number, v: number, step: number): Vector3 {
  return new Vector3(at(u - step, v) - at(u + step, v), step * 2, at(u, v - step) - at(u, v + step)).normalize()
}

export function hills({ to, at, detail }: Work) {
  const fine = detail.garden === 'whole'
  const [N, M] = fine ? [168, 52] : detail.shadows ? [104, 30] : [66, 18]
  const [position, normal, lie]: number[][] = [[], [], []]
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    const [a, r] = [i / N * Math.PI * 2, PAINTED * (OUT / PAINTED) ** (j / M)]
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    const n = facing(at, u, v, 4 + r * 0.05)
    position.push(u, at(u, v) + 0.2 + r * 0.004, v)
    normal.push(...n.toArray())
    lie.push(brush(u, v), smooth(0.93, 0.84, n.y), smooth(PAINTED, PAINTED + 9, r) * smooth(OUT, OUT * 0.8, r) * (1 - smooth(-0.15, 0.25, Math.cos(a)) * smooth(680, 1050, r)))
  }
  const index: number[] = []
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i
    index.push(a, a + N + 1, a + N + 2, a, a + N + 2, a + 1)
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), lie: values(lie, 3) }, index), { name: 'own hills', frame: 'building', finish: 'hill', receives: true })

  // the paths beyond what is painted
  const [spots, across]: number[][] = [[], []]
  for (const { wide, line } of TRAILS) for (let i = 0; i + 1 < line.length; i++) {
    const side = (k: number, s: number) => {
      const [[a, b], [c, d]] = [line[Math.max(0, k - 1)], line[Math.min(line.length - 1, k + 1)]]
      const long = Math.hypot(c - a, d - b)
      const [u, v] = [line[k][0] - (d - b) / long * s * wide, line[k][1] + (c - a) / long * s * wide]
      return { p: [u, at(u, v) + 0.5 + Math.hypot(u, v) * 0.005, v], q: [s, smooth(PAINTED + 2, PAINTED + 8, Math.hypot(u, v))] }
    }
    if (Math.hypot(...line[i + 1]) < PAINTED) continue
    const four = [side(i, 1), side(i + 1, 1), side(i + 1, -1), side(i, -1)]
    for (const k of [0, 1, 2, 0, 2, 3]) {
      spots.push(...four[k].p)
      across.push(...four[k].q)
    }
  }
  to.add(shapeOf({ position: values(spots, 3), normal: values(spots.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), across: values(across, 2) }), { name: 'own paths', frame: 'building', finish: 'trail', receives: true })
}

/** A lump of pale rock, no two sides alike, half in the ground. */
function boulder(fine: boolean) {
  const { position: { array, count } } = new IcosahedronGeometry(1, fine ? 1 : 0).attributes
  const at = Array.from({ length: count }, (_, i) => {
    const p = new Vector3().fromArray(array, i * 3)
    const key = Math.round(p.x * 50) * 3.1 + Math.round(p.y * 50) * 7.7 + Math.round(p.z * 50) * 13.3
    return p.multiplyScalar(0.72 + whole(key) * 0.42)
  })
  const [position, normal, color]: number[][] = [[], [], []]
  for (let i = 0; i < count; i += 3) {
    const [a, b, c] = at.slice(i, i + 3)
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    const tone = new Color('#94836a').multiplyScalar(0.78 + whole(i * 3.7) * 0.3 + n.y * 0.12)
    for (const p of [a, b, c]) {
      position.push(...p.toArray())
      normal.push(...n.toArray())
      color.push(...tone.toArray())
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** Rocks that break through the slope in groups. `free` says where nothing else stands. */
export function rocks({ to, at, detail }: Work, free: (u: number, v: number) => boolean) {
  const random = chance(551)
  const fine = detail.garden === 'whole'
  const stands: Stand[] = []
  for (let i = 0; i < (fine ? 30 : detail.shadows ? 22 : 12); i++) {
    const [a, r] = [random() * Math.PI * 2, 42 + random() * 190]
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    for (let n = 0; n < 2 + random() * 4; n++) {
      const [p, q, size] = [u + (random() - 0.5) * 7, v + (random() - 0.5) * 5, 0.35 + random() ** 2 * 1.5]
      if (free(p, q)) stands.push({ at: [p, at(p, q) + size * 0.1, q], turn: random() * 6.3, size: [size * (1 + random() * 0.6), size * (0.55 + random() * 0.4), size], colour: new Color().setScalar(0.85 + random() * 0.3) })
    }
  }
  to.crowd(to.shape(`boulder ${fine}`, () => boulder(fine)), stands, { name: 'own rocks', frame: 'building', finish: 'blade', casts: true, receives: true })
}

/** The ground near by: straw-coloured grass combed down the slope, dark herbs under the brush, bare earth and the paths. */
export function paintHill(pen: Pen) {
  const random = chance(64)
  const blot = (colour: string, strength: number, u: number, v: number, r: number) => {
    const fade = pen.createRadialGradient(u, v, 0, u, v, r)
    const part = (share: number) => `${colour}${Math.round(strength * share * 255).toString(16).padStart(2, '0')}`
    fade.addColorStop(0, part(1))
    fade.addColorStop(0.5, part(0.7))
    fade.addColorStop(1, part(0))
    pen.fillStyle = fade
    pen.fillRect(u - r, v - r, r * 2, r * 2)
  }
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]
  const HALF = 112
  for (let u = -HALF; u < HALF; u += 3.2) for (let v = -HALF; v < HALF; v += 3.2) { // what grows there, a few metres at a time
    const [a, b] = [u + random() * 3.2, v + random() * 3.2]
    const thick = brush(a, b)
    if (random() < thick) blot(pick(['#5a5c38', '#4c5232', '#686541']), 0.85, a, b, 2.6 + random() * 2)
    else blot(pick(['#b59e63', '#a89058', '#c0aa70', '#9a8655', '#9c7f59']), 0.7, a, b, 2.8 + random() * 2.6)
  }
  for (let i = 0; i < 2400; i++) { // herbs too low to be worth a shape: a clump of small leaves, dark ones under pale ones
    const [u, v] = [(random() - 0.5) * 2 * HALF, (random() - 0.5) * 2 * HALF]
    if (random() > brush(u, v) * 0.9 + 0.08) continue
    const r = 0.3 + random() ** 2 * 0.9
    for (let n = 0; n < 26; n++) {
      const [a, out] = [random() * 6.3, Math.sqrt(random()) * r]
      pen.fillStyle = n < 13 ? pick(['#3c4527aa', '#474f2daa']) : pick(['#6f7749aa', '#858958aa', '#5f6a40aa'])
      pen.beginPath()
      pen.ellipse(u + Math.cos(a) * out, v + Math.sin(a) * out, 0.16 + random() * 0.16, 0.09 + random() * 0.08, random() * 3.1, 0, 6.3)
      pen.fill()
    }
  }
  for (let i = 0; i < 60000; i++) { // the grass itself, in strokes that lie down the hill
    const [u, v] = [(random() - 0.5) * 2 * HALF, (random() - 0.5) * 2 * HALF]
    const green = random() < brush(u, v)
    pen.strokeStyle = green ? pick(['#6b704688', '#3f472a88', '#8f875688']) : pick(['#c9b47a88', '#bda56c88', '#75623f77', '#d3c08a66'])
    pen.lineWidth = 0.05 + random() * 0.07
    pen.beginPath()
    pen.moveTo(u, v)
    pen.lineTo(u + (random() - 0.5) * 0.6, v + 0.15 + random() * 0.45)
    pen.stroke()
  }
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  for (const { wide, line } of TRAILS) for (const [width, colour] of [[2.1, '#6f5c4033'], [1.5, '#a68c66aa'], [0.9, '#bda380cc']] as const) {
    pen.strokeStyle = colour
    pen.lineWidth = wide * width
    pen.beginPath()
    line.forEach(([u, v], i) => (i ? pen.lineTo(u, v) : pen.moveTo(u, v)))
    pen.stroke()
  }
}

/** A tuft of dry grass: thin blades that lean apart. */
function tuft() {
  const random = chance(5)
  const [position, normal, color]: number[][] = [[], [], []]
  const [foot, tip] = [new Color('#6d6138'), new Color('#d6c186')]
  for (let i = 0; i < 13; i++) {
    const [a, out, high] = [i * GOLDEN, 0.2 + random() * 0.5, 0.65 + random() * 0.5]
    const [c, s, r] = [Math.cos(a), Math.sin(a), 0.16 * random()]
    for (const [x, y, z, tone] of [[c * r - s * 0.05, 0, s * r + c * 0.05, foot], [c * r + s * 0.05, 0, s * r - c * 0.05, foot], [c * out, high, s * out, tip]] as const) {
      position.push(x, y, z)
      normal.push(c * 0.3, 0.9, s * 0.3)
      color.push(...tone.toArray())
    }
  }
  return shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3) })
}

/** Dry grass on the open slopes next to the garden, where one sees it stand. */
export function grass({ to, at, detail }: Work, free: (u: number, v: number) => boolean) {
  const random = chance(808)
  const stands: Stand[] = []
  const fine = detail.garden === 'whole'
  for (let i = 0; i < (fine ? 1700 : detail.shadows ? 400 : 80); i++) {
    const [a, r] = [random() * Math.PI * 2, 24 + random() ** 1.4 * 62]
    const [u, v] = [2 + Math.sin(a) * r, Math.cos(a) * r]
    if (random() < brush(u, v) * 0.7 || !free(u, v)) continue
    const size = (0.45 + random() * 0.55) * (fine ? 1 : 1.5)
    stands.push({ at: [u, at(u, v) - 0.05, v], turn: random() * 6.3, size: [size * 1.2, size, size * 1.2], colour: new Color(1, 0.97, 0.9).multiplyScalar(0.8 + random() * 0.4) })
  }
  to.crowd(to.shape('tuft', tuft), stands, { name: 'own grass', frame: 'building', finish: 'blade', receives: true })
}
