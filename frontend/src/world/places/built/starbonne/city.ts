import { Color } from 'three'
import { smooth } from '../../kit/noise'
import { chance, type Random } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { drift } from './hill'

// Below the hills, for whoever turns round: a flat city as a carpet of lights, with its avenues, its bright quarters and dark parks, a river
// of cars, its towers and a line of sea. All of it is made up.

const RAD = Math.PI / 180

/** The front of it lies this far off, and where the haze has it. */
const [NEAR, FAR] = [620, 11500]
/** Where it shines most: shops, theatres and the feet of the towers. A middle, how far it reaches, and how strongly. */
const QUARTERS = [[3400, 5300, 1500, 1.25], [620, 4900, 850, 0.95], [-520, 1950, 520, 0.9], [1500, 2250, 620, 0.85], [-2700, 4300, 1000, 0.9], [350, 2750, 380, 0.6]] as const
/** And where it is dark: parks and a hill, as ovals. */
const PARKS = [[1000, 3250, 620, 360], [2250, 3300, 420, 520], [-1350, 2900, 560, 420], [760, 1700, 260, 200], [-600, 5400, 700, 800], [2300, 7000, 900, 500]] as const
/** How brightly a spot of it shines: about 0.3 where people sleep, more than 1 where they go out, and nothing in a park. */
const shines = (u: number, v: number) => (0.16 + 0.42 * drift(u / 700 + 4, v / 900) ** 1.5 + QUARTERS.reduce((sum, [a, b, r, strong]) => sum + strong * Math.exp(-(((u - a) ** 2 + (v - b) ** 2) / r ** 2)), 0))
  * PARKS.reduce((left, [a, b, p, q]) => left * smooth(0.75, 1.1, Math.hypot((u - a) / p, (v - b) / q)), 1)

/** Its streets run one way on this side of a long avenue and another beyond it: see `carpet` in glow.ts, which draws the same. */
const turned = (u: number, v: number) => (v * 0.835 - u * 0.55 > 2600 ? -0.33 : 0.21)
/** The nearest spot on a street of so wide a net. */
function onStreet(u: number, v: number, [wide, deep]: readonly [number, number], first: boolean): readonly [number, number] {
  const turn = turned(u, v)
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  let [p, q] = [u * c + v * s, v * c - u * s]
  if (first) p = (Math.floor(p / wide) + 0.5) * wide
  else q = (Math.floor(q / deep) + 0.5) * deep
  return [p * c - q * s, q * c + p * s]
}

/** A line that somebody could drive, as where one is at any part of the way, and about how many metres it is. */
interface Way { long: number; at: (t: number) => readonly [u: number, v: number] }
const spotsOf = ({ long, at }: Way, step: number) => { const n = Math.max(2, Math.round(long / step)); return Array.from({ length: n + 1 }, (_, i) => at(i / n)) }
/** The great roads, which are full at this hour: one winds away to the towers, and the other crosses it. */
const ROADS: readonly Way[] = [
  { long: 8800, at: (t) => [520 + 2900 * t ** 1.5 + 760 * Math.sin(t * 9) * (1 - t * 0.5), 1350 + 6200 * t ** 1.3] },
  { long: 10300, at: (t) => [-3700 + 9300 * t, 5500 - 1900 * Math.sin(t * 2.7) + 210 * Math.sin(t * 12)] },
]
/** Lanes on the slopes below, where the houses stand one over another: some along the hill, and some down it. */
const LANES: readonly Way[] = [
  ...[0, 1, 2].map((k): Way => ({ long: 1200 + 260 * k, at: (t) => [-540 - 110 * k + (1200 + 260 * k) * t, 400 + 125 * k + 110 * t * k + 42 * Math.sin(t * (17 - k * 3) + k)] })),
  ...[-1, 0, 1].map((k): Way => ({ long: 600, at: (t) => [30 + 410 * k + 52 * Math.sin(t * 10 + k * 2), 385 + 560 * t] })),
]

/** Dots of light: a spot, what it turns to as the cars move on, its colour and its size. */
class Dots {
  private readonly lists = { position: [] as number[], next: [] as number[], across: [] as number[], tint: [] as number[] }

  /** Few and large ones on small screens, whose dots are wider apart. */
  constructor(private readonly random: Random, private readonly large: number) {}

  put(at: readonly number[], size: number, colour: readonly number[], bright = 1, next = at) {
    const own = this.random()
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      this.lists.position.push(...at)
      this.lists.next.push(...next)
      this.lists.across.push(s, t, size * this.large, own)
      this.lists.tint.push(...colour.map((value) => value * bright))
    }
  }

  raise(to: Work['to'], name: string, finish: 'sparks' | 'cars') {
    const { position, next, across, tint } = this.lists
    to.add(shapeOf({ position: values(position, 3), across: values(across, 4), tint: values(tint, 3), ...(finish === 'cars' && { next: values(next, 3) }) }), { name, frame: 'building', finish })
  }
}
const WARM = ['#ffb46a', '#ffc98a', '#ffa550', '#ffe2bc', '#ffd2a0', '#cfe0ff', '#ff8a4a'].map((each) => new Color(each).toArray())

/** A few lamps at spots of their own, as the neighbours have them in their gardens: u, y, v and how large. */
export function lanterns({ to, detail }: Work, spots: readonly (readonly [number, number, number, number])[]) {
  const dots = new Dots(chance(12), detail.garden === 'whole' ? 1 : 1.3)
  for (const [u, y, v, size] of spots) dots.put([u, y, v], size, WARM[1], 1.3)
  dots.raise(to, 'own lanterns', 'sparks')
}

function lights({ to, at, detail }: Work) {
  const random = chance(90)
  const whole = detail.garden === 'whole'
  // the glow, a sheet over the ground that fades at its edges
  const [PLAIN, ROW] = whole ? [64, 40] : detail.shadows ? [34, 24] : [28, 20]
  const [position, metres, share]: number[][] = [[], [], []]
  const grid = Array.from({ length: ROW + 1 }, (_, j) => Array.from({ length: PLAIN + 1 }, (_, i) => {
    const [a, far] = [(i / PLAIN * 2 - 1) * 84 * RAD, NEAR * (FAR / NEAR) ** (j / ROW)]
    const [u, v] = [Math.sin(a) * far, Math.cos(a) * far]
    return { u, v, y: at(u, v) + 3 + far * 1.2e-3, s: smooth(1, 0.82, Math.abs(a) / (84 * RAD)) * smooth(0.02, 0.2, j / ROW) * (1 - lake(u, v)), b: shines(u, v) }
  }))
  for (let j = 0; j < ROW; j++) for (let i = 0; i < PLAIN; i++) for (const [p, q] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) {
    const { u, v, y, s, b } = grid[j + q][i + p]
    position.push(u, y, v)
    metres.push(u, v)
    share.push(s, b)
  }
  to.add(shapeOf({ position: values(position, 3), metres: values(metres, 2), share: values(share, 2) }), { name: 'own city glow', frame: 'building', finish: 'carpet' })

  // its lamps: most stand along the streets, which run together far off, and close together where people go out
  const dots = new Dots(random, whole ? 1 : 1.5)
  const tone = () => WARM[Math.floor(random() ** 1.5 * WARM.length)]
  const count = whole ? 13000 : detail.shadows ? 4300 : 1150
  for (let i = 0, left = count * 6; i < count && left; left--) {
    const [a, far] = [(random() * 2 - 1) * 80 * RAD, 700 * (FAR / 700) ** (random() ** 0.72)]
    const [u, v] = [Math.sin(a) * far, Math.cos(a) * far]
    const bright = shines(u, v)
    if (random() > bright * 1.15 || lake(u, v) > 0.4) continue
    const [p, q] = random() < 0.38 ? onStreet(u, v, [640, 810], random() < 0.5) : random() < 0.6 ? onStreet(u, v, [160, 202.5], random() < 0.5) : [u, v]
    dots.put([p, at(p, q) + 9 + far * 0.002, q], 0.42 + random() ** 4 * 0.9 + Math.min(0.25, bright * 0.16), tone(), (0.4 + random() * 0.6) * (0.65 + Math.min(1, bright) * 0.6))
    i++
  }
  // the lanes on the slopes: a lamp every few houses, and the windows beside it
  for (const lane of LANES) for (const [u, v] of spotsOf(lane, whole ? 15 : 34)) {
    dots.put([u, at(u, v) + 6, v], 0.75, WARM[2], 0.85)
    for (let n = 0; n < 2; n++) if (random() < 0.62) {
      const [p, q] = [u + (random() - 0.5) * 60, v + (random() - 0.5) * 50]
      dots.put([p, at(p, q) + 4, q], 0.5 + random() * 0.5, WARM[3 + Math.floor(random() * 2)], 0.75)
    }
  }
  for (const [a, far, high] of TOWERS) { const [u, v] = [Math.sin(a * RAD) * far, Math.cos(a * RAD) * far]; dots.put([u, at(u, v) + high + 3, v], 0.9, [1, 0.12, 0.08], 1.4) }
  dots.raise(to, 'own city lights', 'sparks')

  // two rivers of cars: white as they come this way, and red as they go
  const cars = new Dots(random, whole ? 1 : 1.4)
  for (const road of ROADS) {
    const line = spotsOf(road, whole ? 30 : detail.shadows ? 75 : 110)
    for (const [side, colour, bright] of [[1, [1, 0.93, 0.8], 1.15], [-1, [1, 0.16, 0.07], 1.25]] as const) for (let i = 0; i + 2 < line.length; i++) {
      const spot = (k: number) => {
        const [[a, b], [c, d]] = [line[k], line[k + 1]]
        const [long, out] = [Math.hypot(c - a, d - b), side * (9 + Math.hypot(a, b) * 4.2e-3)]
        const [u, v] = [a - (d - b) / long * out, b + (c - a) / long * out]
        return [u, at(u, v) + 12 + Math.hypot(u, v) * 0.002, v]
      }
      if (lake(...line[i]) < 0.3) cars.put(spot(side > 0 ? i + 1 : i), 0.62, colour, bright * (0.75 + random() * 0.5), spot(side > 0 ? i : i + 1))
    }
  }
  cars.raise(to, 'own cars', 'cars')
}

/** Towers that stand together in the haze, and a second, lower group nearer the middle: an angle, how far, how high. */
const TOWERS = Array.from({ length: 26 }, (_, i) => {
  const random = chance(7000 + i)
  const main = i < 17
  return [(main ? 33 : 7) + (random() - 0.5) * (main ? 9 : 8), (main ? 6300 : 5000) + random() * 900, (main ? 130 : 70) + random() ** 2 * (main ? 210 : 90), 34 + random() * 22] as const
})

function towers({ at }: Work, { k }: Baker) {
  k.group = 'own towers'
  for (const [turn, far, high, wide] of TOWERS) {
    const [u, v] = [Math.sin(turn * RAD) * far, Math.cos(turn * RAD) * far]
    const y = at(u, v)
    const colour = ['#8d8a90', '#7c7f8a', '#a09689', '#6d7480'][Math.floor(high) % 4]
    k.box('tower', [u - wide / 2, y - 8, v - wide / 2], [u + wide / 2, y + high * 0.86, v + wide / 2], colour)
    k.box('tower', [u - wide * 0.36, y + high * 0.86, v - wide * 0.36], [u + wide * 0.36, y + high, v + wide * 0.36], colour)
  }
}

/** How much of a spot is sea: it lies to the right of whoever looks out over the city, beyond a long shallow bay. */
const lake = (u: number, v: number) => {
  const [turn, far] = [Math.atan2(u, v) / RAD, Math.hypot(u, v)]
  return smooth(-17, -24, turn) * smooth(7300 + Math.sin(turn * 0.16) * 500, 7800 + Math.sin(turn * 0.16) * 500, far)
}

function sea({ to, at }: Work) {
  const [position, share]: number[][] = [[], []]
  const [N, M] = [26, 8]
  const spot = (i: number, j: number) => {
    const [a, far] = [(-15 - 72 * i / N) * RAD, 7000 + 3000 * j / M]
    const [u, v] = [Math.sin(a) * far, Math.cos(a) * far]
    return { p: [u, at(u, v) + 14, v], s: lake(u, v) * smooth(-87, -76, a / RAD) }
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const { p: at3, s } = spot(i + p, j + q)
    position.push(...at3)
    share.push(s)
  }
  to.add(shapeOf({ position: values(position, 3), share: values(share, 1) }), { name: 'own sea', frame: 'building', finish: 'ocean' })
}

export function city(work: Work, baker: Baker) {
  towers(work, baker)
  lights(work)
  sea(work)
}
