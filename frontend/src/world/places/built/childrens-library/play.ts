import { Matrix4, Vector3 } from 'three'
import type { Work } from '../kind'
import { BEAR, bearing, DECK, finely, turnTo } from './measures'
import { type Person, people } from './people'
import { type At, Solid } from './Solid'

// The globe of play on the deck: each side has a beast or a land from the way it looks. All of it is cut from boards in flat facets.

const RAD = Math.PI / 180
const stands = ([u, v]: readonly [number, number], faces: number) => new Matrix4().makeTranslation(u, DECK, v).multiply(new Matrix4().makeRotationY(turnTo(faces)))
/** An oval ring of a few corners about a point, tipped forwards by `tip` degrees. */
const oval = ([x, y, z]: At, a: number, b: number, sides: number, { tip = 0, turn = 0, square = 0 } = {}): At[] => Array.from({ length: sides }, (_, i) => {
  const t = (i + turn) / sides * 2 * Math.PI
  const [p, q] = [Math.sin(t), Math.cos(t)]
  const k = 1 + square * (1 - Math.max(Math.abs(p), Math.abs(q))) * 1.6
  return [x + p * a * k, y - q * b * k * Math.sin(tip * RAD), z + q * b * k * Math.cos(tip * RAD)]
})
/** Tones that go round a beast, as no two boards were sawn from one tree. */
const sawn = (tones: readonly string[]) => (ring: number, side: number) => tones[(ring * 5 + side * 3) % tones.length]

const BROWN = ['#8a5a37', '#936240', '#7f5232', '#8f5e3a']
const PALE = ['#c79a68', '#bf9160', '#cda273']

/** The line of the slide, from the round door in the bear's front to where it lets its riders out. */
const CHUTE: readonly At[] = [[0, 3.02, 1.25], [-0.08, 2.86, 2.2], [-0.5, 2.3, 3.5], [-0.35, 1.68, 4.75], [0.75, 1.15, 5.85], [2.25, 0.78, 6.45], [3.7, 0.56, 6.4], [4.7, 0.52, 6.1]]
/** A spot so far along a line of points, as a smooth curve through them, and which way it goes there. */
function along(line: readonly At[], t: number): { at: At; way: At } {
  const n = line.length - 1
  const i = Math.min(n - 1, Math.floor(t * n))
  const f = t * n - i
  const [p, q, r, e] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(n, i + 2)]]
  const put = (weigh: (a: number, b: number, c: number, d: number) => number) => [0, 1, 2].map((axis) => weigh(p[axis], q[axis], r[axis], e[axis])) as unknown as At
  return {
    at: put((a, b, c, d) => 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)),
    way: put((a, b, c, d) => 0.5 * ((c - a) + 2 * (2 * a - 5 * b + 4 * c - d) * f + 3 * (3 * b - a - 3 * c + d) * f * f)),
  }
}

/** The bear: it sits up, hollow, as high as a house, and holds a slide that comes out of a round door in its front. */
function bear(work: Work) {
  const { to, detail } = work
  const fine = finely(detail)
  const s = new Solid(fine ? 12 : 6)
  s.place = stands(BEAR.at, BEAR.faces)
  const brown = sawn(BROWN)
  /** Rings joined by planks that run the whole length and grow narrow where it does. */
  const planked = (rings: readonly (readonly At[])[], colour: string | ((ring: number, side: number) => string), foot = false) => {
    let run = 0
    const tone = (j: number, i: number) => (typeof colour === 'string' ? colour : colour(j, i))
    for (let j = 1; j < rings.length; j++) {
      const [p, q] = [rings[j - 1][0], rings[j][0]]
      const next = run + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
      rings[j].forEach((_, i) => {
        const k = (i + 1) % rings[j].length
        const [a, b, c, d] = [rings[j - 1][i], rings[j - 1][k], rings[j][k], rings[j][i]]
        const [x0, x1] = [i * 0.38, (i + 1) * 0.38]
        s.sheet('boards', [a, b, c], [[run, x0], [run, x1], [next, x1]], tone(1, i))
        s.sheet('boards', [a, c, d], [[run, x0], [next, x1], [next, x0]], tone(1, i))
      })
      run = next
    }
    s.face('boards', rings[rings.length - 1], tone(1, 0))
    if (foot) s.face('boards', [...rings[0]].reverse(), tone(1, 0))
  }
  const n = fine ? 20 : 9
  // the body, broad at the seat and narrow at the shoulders, with a paler front
  const front = (i: number) => Math.cos((i + 0.5) / n * 2 * Math.PI) > 0.76
  planked(([[0, 2.15, 1.95, -0.55], [0.5, 2.5, 2.25, -0.55], [1.4, 2.62, 2.34, -0.58], [2.4, 2.45, 2.18, -0.62], [3.3, 2.12, 1.88, -0.62], [4.1, 1.72, 1.52, -0.58], [4.75, 1.22, 1.12, -0.5], [5.1, 0.95, 0.9, -0.45]] as const).filter((_, i) => fine || i % 2 === 0 || i === 7).map(([y, a, b, z]) => oval([0, y, z], a, b, n)), (ring, side) => (front(side) ? PALE[side % 3] : brown(ring, side)))
  /** A ring that stands upright, for what points forwards. */
  const across = (x: number, y: number, z: number, a: number, b: number, sides = fine ? 16 : 8): At[] => Array.from({ length: sides }, (_, i) => {
    const t = (i + 0.5) / sides * 2 * Math.PI
    return [x + Math.cos(t) * a, y + Math.sin(t) * b, z]
  })
  // a large round head, with cheeks, and a muzzle that is nearly all smile
  const Y = 6.05
  planked([across(0, Y - 0.1, -1.72, 0.45, 0.42), across(0, Y - 0.04, -1.45, 1, 0.9), across(0, Y, -0.85, 1.5, 1.3), across(0, Y, -0.15, 1.66, 1.42), across(0, Y - 0.03, 0.45, 1.55, 1.3), across(0, Y - 0.1, 0.88, 1.24, 1.02), across(0, Y - 0.18, 1.12, 0.84, 0.68)], brown, true)
  planked([across(0, Y - 0.5, 0.62, 0.98, 0.7), across(0, Y - 0.5, 1.15, 0.92, 0.64), across(0, Y - 0.48, 1.62, 0.74, 0.52), across(0, Y - 0.45, 1.9, 0.46, 0.32)], sawn(PALE))
  const dark = '#1f1613'
  s.ball('lacquer', [0, Y - 0.2, 1.86], [0.36, 0.25, 0.22], dark, fine ? 14 : 7)
  s.ball('shining', [0.1, Y - 0.07, 2.01], [0.08, 0.035, 0.03], '#d8d8d4', 6)
  s.pipe('lacquer', [[0, Y - 0.36, 1.95], [0, Y - 0.7, 1.95]], 0.032, dark, 5)
  s.pipe('lacquer', [[-0.74, Y - 0.3, 1.58], [-0.62, Y - 0.52, 1.68], [-0.36, Y - 0.68, 1.84], [0, Y - 0.7, 1.95], [0.36, Y - 0.68, 1.84], [0.62, Y - 0.52, 1.68], [0.74, Y - 0.3, 1.58]], 0.038, dark, 5)
  /** A limb along a line, as thick as is said at each point. */
  const limb = (points: readonly (readonly [number, number, number, number])[], side: number) => {
    const sides = fine ? 13 : 7
    const line = points.map(([x, y, z]) => new Vector3(x * side, y, z))
    const square = new Vector3(0, 0, 1)
    planked(line.map((at, i) => {
      const d = line[Math.min(line.length - 1, i + 1)].clone().sub(line[Math.max(0, i - 1)]).normalize()
      square.addScaledVector(d, -square.dot(d)).normalize()
      const other = new Vector3().crossVectors(d, square)
      return Array.from({ length: sides }, (_, m): At => {
        const t = m / sides * 2 * Math.PI
        return at.clone().addScaledVector(square, Math.cos(t) * points[i][3]).addScaledVector(other, Math.sin(t) * points[i][3]).toArray() as unknown as At
      })
    }), brown, true)
  }
  for (const side of [-1, 1]) {
    // eyes that look at whoever comes up the steps, each with the morning in it
    const [x, y, z] = [side * 0.6, Y + 0.3, 0.98]
    s.ball('boards', [x, y, z - 0.07], [0.32, 0.34, 0.16], '#5d3a22', fine ? 12 : 7)
    s.ball('lacquer', [x, y, z + 0.02], [0.215, 0.24, 0.16], '#140e0c', fine ? 12 : 7)
    s.ball('shining', [x + 0.07, y + 0.09, z + 0.15], [0.068, 0.072, 0.035], '#ffffff', 7)
    s.ball('shining', [x - 0.07, y - 0.08, z + 0.16], [0.03, 0.03, 0.02], '#bfc8d0', 5)
    s.pipe('boards', [[x - side * 0.24, y + 0.53, z - 0.01], [x, y + 0.63, z - 0.07], [x + side * 0.27, y + 0.53, z - 0.2]], [0.06, 0.085, 0.05], '#5d3a22', 6)
    // round ears, hollowed out and paler within
    const ear = (r: number, at: number): At[] => Array.from({ length: fine ? 14 : 7 }, (_, i, all = fine ? 14 : 7) => [side * 1.18 + Math.cos(i / all * 2 * Math.PI) * r, Y + 1.14 + Math.sin(i / all * 2 * Math.PI) * r, at])
    planked([ear(0.4, -0.72), ear(0.62, -0.5), ear(0.64, -0.2), ear(0.52, -0.06), ear(0.4, -0.16)], BROWN[2], true)
    s.face('boards', ear(0.42, -0.15), PALE[1])
    limb([[1.35, 4.5, -0.55, 0.5], [1.85, 4.2, -0.4, 0.72], [2.42, 3.55, 0.05, 0.72], [2.42, 2.95, 0.8, 0.66], [1.95, 2.72, 1.6, 0.56], [1.35, 2.78, 2.12, 0.55], [0.95, 2.86, 2.36, 0.4]], side)
    limb([[1.1, 0.95, -0.1, 0.9], [1.7, 1, 0.8, 1], [2.2, 0.98, 1.9, 0.92], [2.5, 0.92, 2.9, 0.76], [2.58, 0.9, 3.3, 0.72]], side)
    // the soles of its feet, which it shows to everybody
    const sole = side * 2.6
    planked([across(sole, 0.98, 3.1, 0.7, 0.8), across(sole, 1.02, 3.35, 0.92, 1.02), across(sole, 1.02, 3.62, 0.9, 1), across(sole, 1, 3.76, 0.72, 0.82)], BROWN[2], true)
    s.face('boards', across(sole, 0.78, 3.775, 0.44, 0.36), PALE[0])
    for (const [a, b] of fine ? [[-0.48, 1.25], [-0.17, 1.5], [0.17, 1.5], [0.48, 1.25]] : []) s.face('boards', across(sole + a, b, 3.775, 0.13, 0.15, 9), PALE[0])
  }
  // the scarf that the bear in the story has
  s.pipe('canvas', Array.from({ length: 17 }, (_, i): At => [Math.sin(i / 16 * 2 * Math.PI) * 1.24, 4.86 - Math.cos(i / 16 * 2 * Math.PI) * 0.16, -0.42 + Math.cos(i / 16 * 2 * Math.PI) * 1.16]), 0.27, '#b3362a', fine ? 10 : 6)
  for (const flip of [false, true]) s.skin('canvas', 2, 5, (a, t) => [0.55 + a * 0.5 + t * 0.14, 4.85 - t * 1.25, 0.86 + Math.sin(t * 2.2) * 0.42 + (flip ? -0.03 : 0.03)], (_, j) => (j === 4 ? '#e6d9bd' : '#b3362a'), { flip: !flip })

  // the round door, warm within, and the slide: steel to sit on, held by planks, with a red rim on either side
  s.pipe('boards', [[0, 3.42, 1.02], [0, 3.42, 1.36]], 0.84, '#6d452a', fine ? 20 : 9)
  s.ball('warm', [0, 3.42, 1.36], [0.72, 0.72, 0.03], '#d99a4e', fine ? 18 : 9)
  const steps = fine ? 30 : 10
  const trough = (r: number, turn: number, t: number): At => {
    const { at: [x, y, z], way: [dx, , dz] } = along(CHUTE, t)
    const long = Math.hypot(dx, dz)
    return [x + dz / long * Math.sin(turn) * r, y + 0.56 - Math.cos(turn) * r * 1.02, z - dx / long * Math.sin(turn) * r]
  }
  const wide = 1.35
  s.skin('steel', fine ? 9 : 4, steps, (a, t) => trough(0.56, (a - 0.5) * 2 * wide, t), '#c3c8c8', { flip: true, metres: (a, t) => [a, t * 9] })
  s.skin('boards', fine ? 9 : 4, steps, (a, t) => trough(0.63, (a - 0.5) * 2 * wide, t), '#a87344', { metres: (a, t) => [t * 9, a * 1.9] })
  for (const side of [-1, 1]) s.pipe('lacquer', Array.from({ length: steps + 1 }, (_, i) => trough(0.6, side * wide, i / steps)), 0.062, '#b3362a', fine ? 7 : 4)
  for (const t of [0.36, 0.55, 0.74]) {
    const { at: [x, y, z] } = along(CHUTE, t)
    for (const side of [-1, 1]) s.pipe('boards', [[x + side * 0.42, 0, z], [x + side * 0.2, y - 0.02, z]], 0.1, '#8a5a37', 7)
  }
  // a soft floor under it, as round as a clearing
  const floor = Array.from({ length: 32 }, (_, i): At => [0.5 + Math.sin(i / 32 * 2 * Math.PI) * 6, 0.03, 1.9 + Math.cos(i / 32 * 2 * Math.PI) * 6.2])
  s.sheet('wool', floor, floor.map(([x, , z]) => [x, z] as const), '#7f8f58')
  s.raise(to, 'own bear')

  // on it, whoever is first this morning
  const base = s.place
  const rider = (t: number, pose: Person['pose'], tall: number, colour: string): Person => {
    const { at: [x, y, z], way } = along(CHUTE, t)
    const [at, d] = [new Vector3(x, y, z).applyMatrix4(base), new Vector3(way[0], 0, way[2]).transformDirection(base)]
    return { at: [at.x, at.y + 0.02, at.z], turn: Math.atan2(d.x, d.z), pose, tall, colour, near: detail.mouldings }
  }
  people(work, [rider(0.2, 'slide', 1.16, '#cf9a2c'), rider(0.5, 'slide', 1.22, '#34699a'), rider(0.9, 'seat', 1.1, '#3f7d57')], 'own riders')
}

/** North: floes that rock on springs, over a floor as blue as the sea under ice. */
function floes(work: Work) {
  const { to, detail, random } = work
  const all: Person[] = []
  const s = new Solid(finely(detail) ? 10 : 6)
  const middle = bearing(1, 58.6)
  s.place = stands(middle, 355)
  const blob = (x: number, z: number, a: number, b: number, n: number, rough: number) => Array.from({ length: n }, (_, i): [number, number] => {
    const t = i / n * 2 * Math.PI
    const r = 1 - rough * random()
    return [x + Math.sin(t) * a * r, z + Math.cos(t) * b * r]
  })
  const sea = blob(0, 0.3, 17, 4.9, 22, 0.1)
  s.sheet('dressed', sea.map(([x, z]): At => [x, 0.03, z]), sea, '#8db0bd')
  for (let i = 0; i < 14; i++) {
    const [x, z] = [-13.4 + i * 2.06, (i % 3 - 1) * 2.5 + random() * 0.5]
    const r = 0.75 + random() * 0.55
    const [y, tip] = [0.34 + random() * 0.16, (random() - 0.5) * 0.14]
    const plan = blob(x, z, r * 1.25, r, 7, 0.28)
    const top = plan.map(([a, b]): At => [a, y + 0.2 + (a - x) * tip, b])
    s.loft('painted', [plan.map(([a, b]): At => [a * 0.94 + x * 0.06, y + (a - x) * tip, b * 0.94 + z * 0.06]), top], (_, side) => ['#dfe6e8', '#cfdadf', '#e6ebeb'][side % 3], { foot: true })
    s.pipe('steel', [[x, 0, z], [x, y, z]], 0.13, '#5f6a70', 6)
    if ([2, 3, 6, 9, 10, 12].includes(i)) { // whoever jumps from one to the next
      const spot = new Vector3(x, y + 0.2, z).applyMatrix4(s.place)
      all.push({ at: [spot.x, spot.y + (i % 3 ? 0 : 0.35), spot.z], turn: turnTo(355) + (i % 2 ? 1.3 : -1.5), pose: i % 3 ? i % 2 ? 'wave' : 'stand' : 'run', tall: 1.06 + random() * 0.2, near: detail.mouldings, far: !detail.mouldings })
    }
  }
  // one higher than the others to climb, with an edge of ice
  s.loft('painted', [oval([14.6, 0, 0.2], 1.8, 1.5, 6), oval([14.7, 1.6, 0], 1.3, 1, 6), oval([15, 2.9, -0.1], 0.5, 0.4, 6)], (r, side) => ['#e6ebeb', '#bcd3de', '#d5e2e6'][(r + side) % 3])
  s.raise(to, 'own floes')
  if (finely(detail)) people(work, all, 'own jumpers')
}

/** East: a dragon that lies along the deck, red and green, with steps up its back. */
function dragon({ to, detail }: Work) {
  const s = new Solid(8)
  s.place = stands(bearing(92, 61.4), 168)
  const spine: readonly (readonly [number, number, number, number])[] = [[0.9, 0.35, -5.4, 0.12], [0.3, 0.55, -4.2, 0.34], [-0.5, 0.75, -2.8, 0.56], [-0.3, 1, -1.2, 0.78], [0.4, 1.05, 0.5, 0.8], [0.5, 1.1, 2, 0.62], [0, 1.6, 3.1, 0.46], [-0.3, 2.2, 3.9, 0.42]]
  s.loft('boards', spine.map(([x, y, z, r]) => Array.from({ length: 8 }, (_, i): At => [x + Math.cos(i / 8 * 2 * Math.PI) * r, Math.max(0.02, y + Math.sin(i / 8 * 2 * Math.PI) * r), z])), (_, side) => (side < 4 ? ['#b3302a', '#a62a26'][side % 2] : '#3f8a55'), { foot: true })
  spine.slice(1, -1).forEach(([x, y, z, r], i) => {
    for (const side of [0, 0.8]) s.loft('painted', [[[x - 0.07, y + r * 0.9, z + side - 0.35], [x + 0.07, y + r * 0.9, z + side - 0.35], [x + 0.07, y + r * 0.9, z + side + 0.25], [x - 0.07, y + r * 0.9, z + side + 0.25]].reverse() as unknown as At[], Array.from({ length: 4 }, (): At => [x, y + r * 0.9 + 0.5, z + side - 0.2])], i % 2 ? '#e0a526' : '#3f8a55', { top: false })
  })
  const head = (z: number, y: number, a: number, b: number): At[] => Array.from({ length: 8 }, (_, i) => [-0.3 + Math.cos((i + 0.5) / 8 * 2 * Math.PI) * a, y + Math.sin((i + 0.5) / 8 * 2 * Math.PI) * b, z])
  s.loft('boards', [head(3.5, 2.25, 0.46, 0.44), head(4.1, 2.35, 0.62, 0.52), head(4.9, 2.2, 0.46, 0.36), head(5.5, 2.1, 0.36, 0.24)], (_, side) => (side < 4 ? '#b3302a' : '#3f8a55'), { foot: true })
  for (const side of [-1, 1]) {
    s.ball('lacquer', [-0.3 + side * 0.42, 2.68, 4.3], [0.13, 0.15, 0.13], '#f0ead8', 7)
    s.ball('lacquer', [-0.3 + side * 0.47, 2.7, 4.39], [0.06, 0.08, 0.06], '#14100e', 6)
    s.pipe('painted', [[-0.3 + side * 0.3, 2.7, 3.9], [-0.3 + side * 0.55, 3.2, 3.5]], [0.1, 0.03], '#e0a526', 6)
    for (const z of [-1.1, 1.1]) s.loft('boards', [oval([side * 1.05, 0, z + 0.25], 0.34, 0.5, 6), oval([side * 0.85, 0.9, z], 0.3, 0.38, 6)], '#3f8a55')
  }
  for (let i = 0; i < 5; i++) s.box('painted', [0.95 + i * 0.3, 0, -0.3], [1.3 + i * 0.3, 1.5 - i * 0.28, 0.6], '#3f8a55')
  s.raise(to, 'own dragon', { casts: finely(detail) })
}

/** West: an eagle that lands over the deck on posts, with ropes to climb below it. */
function eagle({ to, detail }: Work) {
  const whole = finely(detail)
  const s = new Solid(8)
  s.place = stands(bearing(284, 60.5), 275)
  const [Y, brown] = [6.1, sawn(['#6b4a30', '#77543a', '#5f412a'])]
  const body = (z: number, y: number, a: number, b: number, n = 8): At[] => Array.from({ length: n }, (_, i) => [Math.cos((i + 0.5) / n * 2 * Math.PI) * a, Y + y + Math.sin((i + 0.5) / n * 2 * Math.PI) * b, z])
  s.loft('boards', [body(-3, -0.1, 0.9, 0.12), body(-1.6, 0, 0.62, 0.4), body(-0.2, 0.05, 0.85, 0.7), body(1, 0.25, 0.6, 0.58)], brown, { foot: true })
  s.loft('painted', [body(0.8, 0.3, 0.58, 0.54), body(1.5, 0.55, 0.52, 0.48), body(2, 0.55, 0.36, 0.34)], '#e6e0d2', { foot: true })
  s.loft('lacquer', [body(1.95, 0.5, 0.24, 0.22, 6), body(2.35, 0.34, 0.12, 0.14, 6), body(2.5, 0.1, 0.03, 0.05, 6)], '#e0a526', { foot: true })
  for (const side of [-1, 1]) {
    s.ball('lacquer', [side * 0.4, Y + 0.75, 1.72], [0.08, 0.09, 0.09], '#14100e', 6)
    // three joints to a wing, each of boards like feathers
    const wing: readonly (readonly [number, number, number, number])[] = [[0.6, 0.35, 0.9, -1], [2.4, 1.3, 1.1, -1.3], [4.1, 1.25, 0.7, -1.7], [5.5, 0.7, -0.4, -2.3]]
    for (let i = 0; i < 3; i++) {
      const [a, b] = [wing[i], wing[i + 1]]
      const put = ([x, y, z0, z1]: typeof a, lift: number): At[] => [[side * x, Y + y + lift, z0], [side * x, Y + y + lift - 0.12, z1]]
      for (const [lift, up] of [[0.1, true], [-0.08, false]] as const) {
        const [p, q, r, t] = [...put(a, lift), ...put(b, lift)]
        const face = [p, r, t, q]
        s.sheet('boards', (side > 0) === up ? face : [...face].reverse(), (side > 0) === up ? [[0, 0], [0, 2], [2.4, 2], [2.4, 0]] : [[2.4, 0], [2.4, 2], [0, 2], [0, 0]], up ? '#6b4a30' : '#8a6a4c')
      }
      if (i) s.face('painted', ([[side * a[0], Y + a[1] - 0.05, a[3]], [side * b[0], Y + b[1] - 0.05, b[3]], [side * (b[0] - 0.3), Y + b[1] - 0.25, b[3] - 0.8], [side * (a[0] + 0.3), Y + a[1] - 0.25, a[3] - 0.8]] as At[])[side > 0 ? 'slice' : 'reverse'](), '#e6e0d2')
    }
    for (const z of [-1.2, 1]) s.pipe('boards', [[side * 2.8, 0, z * 1.6], [side * 2.1, 7.4, z]], 0.14, '#9a7a56', 8)
  }
  if (whole) for (let i = -4; i <= 4; i++) {
    s.pipe('dressed', [[i * 0.6, 0.1, 2.3], [i * 0.5, 5.2, 0.9]], 0.022, '#c9b88f', 4)
    s.pipe('dressed', [[-2.5 + Math.abs(i) * 0.05, 0.9 + (i + 4) * 0.5, 2.1 - (i + 4) * 0.13], [2.5 - Math.abs(i) * 0.05, 0.9 + (i + 4) * 0.5, 2.1 - (i + 4) * 0.13]], 0.022, '#c9b88f', 4)
  }
  const floor = oval([0, 0.03, 0.3], 5.2, 3.9, 20)
  s.sheet('wool', floor, floor.map(([x, , z]) => [x, z] as const), '#a8693c')
  s.raise(to, 'own eagle', { casts: finely(detail) })
}

/** North-west: a volcano in grey facets, its cracks alight and a red glow within. */
function volcano({ to, random, detail }: Work) {
  const s = new Solid(8)
  s.place = stands(bearing(321, 62.3), 321)
  const n = 11
  const rough = (a: number, y: number, turn: number) => oval([0, y, 0], a, a * 0.8, n, { turn }).map(([x, h, z]): At => [x * (0.92 + random() * 0.16), h + random() * 0.3 * (y > 0 ? 1 : 0), z * (0.92 + random() * 0.16)])
  const rings = [rough(3.3, 0, 0), rough(2.7, 1.7, 0.5), rough(1.95, 3.5, 0), rough(1.25, 5.2, 0.5), rough(1.05, 5.9, 0)]
  s.loft('concrete', rings, sawn(['#5c5d60', '#68696b', '#505255', '#727273']), { top: false })
  s.loft('shining', [rings[4].map(([x, y, z]): At => [x * 0.9, y - 0.05, z * 0.9]).reverse(), rings[4].map(([x, y, z]): At => [x * 0.5, y - 1, z * 0.5]).reverse()], '#a8260f')
  for (const side of [0, 2, 5, 7, 9]) { // the cracks follow the edges of the facets
    for (let j = 0; j < 4; j++) s.pipe('shining', [rings[j][(side + j) % n], rings[j + 1][(side + j) % n]].map(([x, y, z]): At => [x * 1.005, y, z * 1.005]), j ? 0.055 : 0.07, '#e0581a', 4)
  }
  const floor = oval([0, 0.03, 0.3], 5, 4.4, 18)
  s.sheet('wool', floor, floor.map(([x, , z]) => [x, z] as const), '#7a3a2c')
  s.raise(to, 'own volcano', { casts: finely(detail) })
}

/** South: hammocks among reeds, and one large ape that has seen it all. */
function jungle({ to, random, detail }: Work) {
  const whole = finely(detail)
  const s = new Solid(8)
  s.place = stands(bearing(171, 57.6), 171)
  const dark = sawn(['#3b3836', '#45413e', '#33302f'])
  s.loft('boards', [oval([5, 0, 0], 1.25, 1, 8), oval([5, 1.3, 0.05], 1.35, 1.05, 8, { turn: 0.5 }), oval([5, 2.5, 0.2], 1.1, 0.8, 8), oval([5, 2.9, 0.35], 0.6, 0.5, 8)], dark)
  s.loft('boards', [oval([5, 2.75, 0.5], 0.5, 0.5, 8), oval([5, 3.2, 0.5], 0.62, 0.6, 8), oval([5, 3.75, 0.4], 0.34, 0.36, 8)], dark)
  s.ball('boards', [5, 3, 0.98], [0.34, 0.26, 0.2], '#8f7a66', 8)
  for (const side of [-1, 1]) {
    s.ball('lacquer', [5 + side * 0.17, 3.36, 1.02], [0.06, 0.07, 0.04], '#e8dcc0', 6)
    s.pipe('boards', [[5 + side * 1.1, 2.4, 0.2], [5 + side * 1.75, 1.3, 0.6], [5 + side * 1.5, 0.2, 1.3]], [0.42, 0.3], '#3b3836', 7)
  }
  for (const x of [-6.5, -3.2, 0.1]) {
    for (const end of [0, 2.8]) s.pipe('boards', [[x + end, 0, 0], [x + end, 2.3, 0]], 0.09, '#9a7a56', 7)
    s.skin('canvas', 8, 2, (a, b) => [x + a * 2.8, 1.9 - Math.sin(a * Math.PI) * 1.1 + (b - 0.5) ** 2 * 1.2 * Math.sin(a * Math.PI), (b - 0.5) * 0.9 * Math.sin(a * Math.PI) ** 0.5], x < -4 ? '#c9532f' : x < 0 ? '#2b8a8c' : '#e0a526', { flip: true })
  }
  if (whole) for (let i = 0; i < 46; i++) {
    const [x, z] = [-7.5 + random() * 11, -1.6 - random() * 0.8]
    s.pipe('dressed', [[x, 0, z], [x + (random() - 0.5) * 0.5, 2.2 + random() * 1.3, z + random() * 0.3]], [0.045, 0.01], i % 3 ? '#6f8a3e' : '#8fa352', 4)
  }
  const floor = oval([0, 0.03, 0], 8.6, 2.6, 22)
  s.sheet('wool', floor, floor.map(([x, , z]) => [x, z] as const), '#6f8448')
  s.raise(to, 'own jungle')
}

export function play(work: Work) {
  bear(work)
  floes(work)
  if (!finely(work.detail)) return // from where one arrives nothing else is seen, and Low has no room for it
  dragon(work)
  eagle(work)
  volcano(work)
  jungle(work)
}
