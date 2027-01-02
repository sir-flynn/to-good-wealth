import { Color, Vector3 } from 'three'
import { Faces, type Point } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { grow, type Kind } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { gum } from './gum'
import { brush, grass, rocks } from './hill'
import { COURT, GOLDEN, SIDES, TERRACES, WALL } from './measures'

// The hillside about the garden as nobody tends it: grey-green scrub with bare earth between, oaks, groups of tall gum trees, and thin palms
// in twos and threes.

/** What the garden covers. */
const tended = (u: number, v: number) => (u > SIDES[0] - 1 && u < SIDES[1] + 1 && v > WALL.v - 5.5 && v < TERRACES[2].v[1] + 3) || (u > COURT.u[0] - 1 && u < COURT.u[1] + 2 && v > COURT.v[0] - 4 && v < COURT.v[1] + 1)
/** The way the camera looks as somebody arrives, and from the balcony over the city. */
const before = (u: number, v: number, high: number) => v > 30 && Math.abs(u - 2) < 24 + (v - 30) * 0.5 && high > 5

/** Where palms and gums stand: the middle of each group, how many, and how far apart. */
const PALMS = [[-50, -29, 3], [43, -36, 2], [-44, 24, 2], [44, 8, 3], [-10, -44, 2], [58, -40, 2], [-70, -38, 3]] as const
const GUMS = [[-46, -44, 6], [20, -52, 5], [62, -70, 6], [-84, 6, 5], [72, 26, 4], [-12, -84, 6], [-58, 70, 4]] as const

const RAD = Math.PI / 180
/** The stem of a fan palm, a unit high: thin, and a little thicker at its foot. */
function palmStem() {
  const faces = new Faces(() => 0.5)
  faces.lathe('blade', 0, 0, [[0.38, 0], [0.24, 0.06], [0.19, 0.5], [0.17, 1]], '#8b7a66', 7)
  return faces.raise()[0].shape
}
/** Its head: stiff fans on stalks all round, the lowest hanging, and dead ones folded against the stem below them. */
function palmHead(fine: boolean) {
  const random = chance(31)
  const faces = new Faces(() => 0.5)
  const tone = new Color()
  const [n, blades] = fine ? [34, 7] : [12, 4]
  const fan = (turn: number, rise: number, stalk: number, reach: number, colour: string) => {
    const way = new Vector3(Math.cos(turn) * Math.cos(rise), Math.sin(rise), Math.sin(turn) * Math.cos(rise))
    const side = new Vector3(-Math.sin(turn), 0, Math.cos(turn))
    const heart = way.clone().multiplyScalar(stalk)
    for (let i = 0; i < blades; i++) {
      const [a, half] = [(i / (blades - 1) - 0.5) * 150 * RAD, 150 * RAD / (blades - 1) * 0.5]
      const point = (angle: number, far: number, drop: number): Point => [0, 1, 2].map((k) => heart.getComponent(k) + (way.getComponent(k) * Math.cos(angle) + side.getComponent(k) * Math.sin(angle)) * far - (k === 1 ? drop : 0)) as unknown as Point
      const c = `#${tone.set(colour).multiplyScalar(0.82 + random() * 0.4).getHexString()}`
      faces.tri('blade', heart.toArray(), point(a - half * 0.8, reach * 0.62, 0.03), point(a, reach * (0.9 + random() * 0.15), 0.22), c)
      faces.tri('blade', heart.toArray(), point(a, reach * (0.9 + random() * 0.15), 0.22), point(a + half * 0.8, reach * 0.62, 0.03), c)
    }
  }
  for (let i = 0; i < n; i++) fan(i * GOLDEN, 1.25 - 1.75 * (i / n) + random() * 0.15, 0.55 + random() * 0.3, 0.95 + random() * 0.25, ['#6f8448', '#5e763c', '#829455'][i % 3])
  for (let i = 0; i < n * 0.5; i++) fan(i * GOLDEN, -1.15 - random() * 0.25, 0.3 + i / n * 1.6, 0.75, '#8d7452')
  const { shape } = faces.raise()[0]
  // light falls on it as on a ball, or every blade would glitter
  const { position: { array: at }, normal: { array: falls } } = shape.attributes
  for (let i = 0; i < at.length; i += 3) new Vector3(at[i], at[i + 1] + 0.7, at[i + 2]).normalize().toArray(falls, i)
  return shape
}

export function wild(work: Work) {
  const { plant, at, to, detail } = work
  const random = chance(1909)
  const whole = detail.garden === 'whole'
  /** The camera goes round at this distance from the front, low over the hill behind: nothing stands in its way there. */
  const round = (u: number, v: number) => v < 4 && Math.abs(Math.hypot(u, v) - 40) < 5
  const near: Parameters<Work['plant']>[1][number][] = []
  const far: Stand[] = []
  // shrubs stand where the ground is painted green, and a few lie scattered on the grass between
  const count = whole ? 2500 : detail.shadows ? 1300 : 330
  for (let i = 0; i < count; i++) {
    const [a, r] = [(random() < 0.46 ? 0 : Math.PI) + random() * Math.PI /* more of it behind, where the hill is seen from the pool */, 30 + 300 * random() ** 1.15]
    const [u, v] = [2 + Math.cos(a) * r, 4 + Math.sin(a) * r]
    const thick = brush(u, v)
    if (random() > thick * 0.9 + 0.03 || tended(u, v) || round(u, v)) continue
    const tint = new Color(1, 0.98, 1.1).lerp(new Color(0.86, 1, 1.08), random()).multiplyScalar(0.95 + random() * 0.45)
    const large = r < 52 ? 1 : 1.2 + random() * 1.1 // far off it closes into thickets
    const [high, wide] = [(0.9 + random() ** 2 * 1.7) * (r < 52 ? 0.9 : 1.2) * (0.6 + thick * 0.6), (1 + random() * 1.3) * large * (whole ? 1 : 1.3)]
    if (r < 52) near.push({ at: [u, v], high, wide, tint })
    else far.push({ at: [u, at(u, v) - 0.1 * high, v], turn: random() * 6.3, size: [wide, high, wide], colour: tint })
  }
  // and down to the city, thickets and trees as large as they look from here
  for (let i = 0; i < (whole ? 1450 : detail.shadows ? 600 : 130); i++) {
    const [a, r] = [(random() * 2 - 1) * 1.45, 130 + random() ** 1.5 * 900]
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    if (random() > brush(u, v) * 0.9 + 0.1) continue
    const wide = (2 + random() * 5) * Math.min(1.2, 0.5 + r / 500)
    far.push({ at: [u, at(u, v) - 0.4, v], turn: random() * 6.3, size: [wide, wide * (0.6 + random() * 0.6), wide], colour: new Color(0.84, 0.92, 1.05).multiplyScalar(0.85 + random() * 0.45) })
  }
  // trees along the ridges behind, which would else be as smooth as dunes against the sky
  for (let i = 0; i < (whole ? 300 : detail.shadows ? 170 : 50); i++) {
    const [a, r] = [(0.35 + random() * 1.3) * Math.PI, 110 + random() ** 1.3 * 890]
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    if (random() > 0.25 + brush(u, v) * 0.75) continue
    const high = (3 + random() * 6) * Math.min(1.3, 0.6 + r / 700)
    if (round(u, v) || tended(u, v)) continue
    far.push({ at: [u, at(u, v) - 0.6, v], turn: random() * 6.3, size: [high * (0.6 + random() * 0.5), high, high * (0.6 + random() * 0.5)], colour: new Color(0.95, 1, 0.95).multiplyScalar(0.85 + random() * 0.35) })
  }
  rocks(work, (u, v) => !tended(u, v) && !round(u, v))
  grass(work, (u, v) => !tended(u, v))
  plant('bush', near, 1)
  // from fifty metres a shrub is a few dots, and the plainest there is will do at every level
  to.crowd(to.shape('scrub', () => grow('bush', 'sketch')), far, { name: 'own scrub', frame: 'building', finish: 'leaves', receives: true })

  const trees = new Map<`${Kind} ${0 | 1 | 2}`, Parameters<Work['plant']>[1][number][]>()
  const put = (kind: Kind, u: number, v: number, high: number, wide: number, tint: Color) => {
    if (tended(u, v) || before(u, v, high)) return
    const far = Math.hypot(u, v)
    const key = `${kind} ${far < 58 ? 2 : far < 110 ? 1 : 0}` as const
    trees.set(key, [...(trees.get(key) ?? []), { at: [u, v], high, wide, tint }])
  }
  const palms = PALMS.flatMap(([u, v, n]) => Array.from({ length: n }, (_, i): Stand => {
    const [a, b] = [u + i * 3.1 - 2, v + (i % 2) * 2.6]
    return { at: [a, at(a, b) - 0.2, b], turn: random() * 6.3, size: [1 + random() * 0.15, 16 + random() * 8, 1 + random() * 0.15] }
  }))
  // the crown keeps its size however tall the stem is, so they are two shapes
  to.crowd(to.shape('palm stem', palmStem), palms, { name: 'palm stems', frame: 'building', finish: 'blade', casts: true, receives: true })
  to.crowd(to.shape(`palm head ${whole}`, () => palmHead(whole)), palms.map(({ at: [u, y, v], turn, size }) => ({ at: [u, y + (size as readonly number[])[1], v], turn, size: 1 })), { name: 'palm heads', frame: 'building', finish: 'blade', casts: true, receives: true })
  const gums = [[], []] as [Stand[], Stand[]]
  for (const [u, v, n] of GUMS) for (let i = 0; i < (detail.shadows ? n : n - 2); i++) {
    const [a, b, high] = [u + (random() - 0.5) * 19, v + (random() - 0.5) * 15, 16 + random() * 8]
    if (tended(a, b) || before(a, b, high)) continue
    const wide = high * (0.22 + random() * 0.07)
    gums[whole && Math.hypot(a, b) < 105 ? 0 : 1].push({ at: [a, at(a, b) - 0.2, b], turn: random() * 6.3, size: [wide, high, wide], colour: new Color(0.96, 1, 0.98).multiplyScalar(0.85 + random() * 0.3) })
  }
  gums.forEach((stands, i) => to.crowd(to.shape(`gum ${i}`, () => gum(!i)), stands, { name: `own trees gum${i}`, frame: 'building', finish: 'leaves', casts: true, receives: true }))
  for (let i = 0; i < (whole ? 46 : detail.shadows ? 26 : 18); i++) { // oaks and low trees in the folds
    const [a, r] = [random() * Math.PI * 2, 44 + random() * 150]
    put('broad', Math.cos(a) * r, Math.sin(a) * r, 5.5 + random() * 4, 3.4 + random() * 1.8, new Color(0.9, 1, 0.9).multiplyScalar(0.85 + random() * 0.3))
  }
  for (const [key, list] of trees) plant(key.split(' ')[0] as Kind, list, Number(key.slice(-1)) as 0 | 1 | 2)
}
