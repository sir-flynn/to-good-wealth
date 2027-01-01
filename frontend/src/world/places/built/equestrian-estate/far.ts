import type { Spot } from '../../kit/building/Faces'
import { wall } from '../../kit/building/Walls'
import { alongLine } from '../../kit/land/rows'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { STONE, towards } from './measures'
import { dryWalls } from './walls'

// What is seen over the roofs: fields between walls and thorn hedges, up to a long level hill, and a church in the valley behind.

/** A line across the view, `away` behind the yard, that swings a little as old boundaries do. */
const across = (away: number, from: number, to: number, swing: number, step = 60): Spot[] => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => {
  const u = from + i * step
  return [u, -away + Math.sin(u / 170 + swing) * away * 0.06]
})
/** One that climbs away from the yard. */
const uphill = (u: number, from: number, to: number, lean: number): Spot[] => Array.from({ length: 7 }, (_, i) => {
  const v = from + (to - from) * i / 6
  return [u + lean * i * (to - from) / 6 + Math.sin(v / 90 + u) * 5, -v]
})
/** Rows of fields that grow larger the further off they lie: four up the hill, and as many down to the valley in the west. */
const HEDGES = [1, -1].flatMap((way) => Array.from({ length: 4 }, (_, row) => {
  const reach = (n: number) => way * (way > 0 ? 205 : 170) * 1.52 ** n
  const [near, next, wide] = [reach(row), reach(row + 1), 400 + row * 100]
  const climbing = Array.from({ length: 2 + row % 2 }, (_, i) => uphill((i - 0.5) * 290 - 90 + Math.sin(row * 5 + way) * 90, near, next, Math.sin(row * 3 + i * 2) * 0.2))
  return [across(near, -wide, wide, row * 1.3 + way), ...(row < 3 ? climbing : [])]
}).flat())

function hedges(work: Work) {
  const { k, at, whole, plant } = work
  k.group = 'own far hedges'
  const random = chance(1794)
  const trees: { at: Spot; high: number }[] = []
  const bushes: { at: Spot; high: number; wide: number }[] = []
  for (const line of HEDGES) line.slice(1).forEach((b, i) => {
    const a = line[i]
    if (random() < 0.1) return
    const end = 0.96
    alongLine(k, 'hedge', [...a, a[0] + (b[0] - a[0]) * end, a[1] + (b[1] - a[1]) * end], at, { high: 1.2 + random() * 0.7, thick: 1.7, step: whole ? 30 : 60, foot: 1.5, colour: ['#5c7040', '#667a47', '#55683a'][Math.floor(random() * 3)] })
    const on = (t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    for (let n = 0; n < 3; n++) bushes.push({ at: on((n + random()) / 3), high: 2.4 + random() * 2.8, wide: 2.2 + random() * 2.8 })
    for (let n = 0; n < 2; n++) if (random() < 0.36) trees.push({ at: on(random()), high: 8 + random() * 7 })
  })
  // beeches and ashes in small groups on the skyline, and a belt of them further along
  for (const [bearing, far, many, spread] of [[96, 840, 12, 34], [106, 880, 7, 16], [114, 900, 16, 42], [127, 860, 11, 26], [84, 780, 22, 90], [141, 760, 16, 60]]) {
    const [u, v] = towards(bearing, far)
    for (let i = 0; i < many; i++) trees.push({ at: [u + (random() - 0.5) * spread * 2, v + (random() - 0.5) * 34], high: 11 + random() * 9 })
  }
  const near = (each: { at: Spot }) => Math.hypot(...each.at) < 300
  plant('broad', trees.filter(near), 1)
  const beyond = trees.filter((each) => !near(each))
  plant('broad', [...(whole ? beyond : beyond.filter((_, i) => i % 2)), ...(whole ? bushes : bushes.filter((_, i) => i % 2))], 0)
  // the wood to the left: an edge of whole trees, and crowns behind it
  const wood = Array.from({ length: whole ? 120 : 60 }, (_, i) => ({ at: [-97 - (i % 3 ? 12 + random() * 75 : random() * 9), -125 + random() * 255] as Spot, high: 12.5 + random() * 5, edge: i % 3 === 0 }))
  plant('broad', wood.filter(({ edge }) => edge), 1)
  plant('broad', wood.filter(({ edge }) => !edge), 0)
  plant('bush', Array.from({ length: whole ? 46 : 16 }, () => ({ at: [-90.5 - random() * 6, -124 + random() * 252] as Spot, high: 2 + random() * 2.4 })), 1)
  dryWalls(work, [across(142, -90, 190, 2.2, 40)], false)
}

/** Where the church stands, in the valley behind whoever arrives. The houses about it are the map's. */
export const CHURCH = towards(246, 800)

/** A small church with a square tower and a porch, and the trees of its yard. */
function church({ k, at, plant }: Work) {
  k.group = 'own church'
  const [cu, cv] = CHURCH
  const y = at(cu, cv)
  const [ROOF, WINDOW] = ['#726a56', '#3b3a38']
  const nave = (u: number, wide: number, deep: number, eaves: number, rise: number) => {
    const [n, s, l, r] = [cv - deep / 2, cv + deep / 2, u - wide / 2, u + wide / 2]
    const [e, top] = [y + eaves, y + eaves + rise]
    for (const [p, q] of [[[r, s], [l, s]], [[l, n], [r, n]], [[r, n], [r, s]], [[l, s], [l, n]]] as [Spot, Spot][]) {
      const W = wall(p, q)
      k.face('cotswold', W, 0, W.length, y - 2, e, 0, STONE)
      if (W.length > 8) for (let i = 1; i < 5; i++) k.face('dressing', W, W.length * i / 5 - 0.6, W.length * i / 5 + 0.6, y + 1.6, e - 1, 0.03, WINDOW)
    }
    k.quad('slate', [l, e, s], [r, e, s], [r, top, cv], [l, top, cv], ROOF)
    k.quad('slate', [r, e, n], [l, e, n], [l, top, cv], [r, top, cv], ROOF)
    k.tri('cotswold', [r, e, s], [r, e, n], [r, top, cv], STONE)
    k.tri('cotswold', [l, e, n], [l, e, s], [l, top, cv], STONE)
  }
  nave(cu, 20, 8, 6, 5)
  nave(cu + 14, 8, 6, 4.5, 3.6)
  const [half, high] = [2.9, 16]
  const tower = cu - 10 - half
  k.box('cotswold', [tower - half, y - 2, cv - half], [tower + half, y + high, cv + half], STONE)
  for (const h of [6, 11, 15.4]) k.box('dressing', [tower - half - 0.15, y + h, cv - half - 0.15], [tower + half + 0.15, y + h + 0.3, cv + half + 0.15], STONE, '')
  for (const way of [-1, 1]) for (const [p, q] of [[1, 0], [0, 1]]) k.box('dressing', [tower + p * way * (half + 0.02) - q * 0.6 - 0.02, y + 12, cv + q * way * (half + 0.02) - p * 0.6 - 0.02], [tower + p * way * (half + 0.02) + q * 0.6 + 0.02, y + 14.4, cv + q * way * (half + 0.02) + p * 0.6 + 0.02], WINDOW)
  for (let i = 0; i < 12; i++) { // battlements, three on a side
    const [side, n] = [i >> 2, i % 4]
    const t = -half + 0.4 + n * (half * 2 - 0.8) / 3
    const [u, v] = [[t, -half + 0.2], [t, half - 0.2], [n === 1 || n === 2 ? half - 0.2 : -half + 0.2, n % 2 ? 1 : -1]][side]
    k.box('cotswold', [tower + u - 0.5, y + high, cv + v - 0.25], [tower + u + 0.5, y + high + 1, cv + v + 0.25], STONE)
  }
  const random = chance(1210)
  const trees: { at: Spot; high: number }[] = []
  for (let i = 0; i < 46; i++) {
    const [a, r] = [random() * 6.283, 24 + random() ** 0.8 * 190]
    trees.push({ at: [cu + Math.sin(a) * r * 1.5, cv + Math.cos(a) * r * 0.7], high: 8 + random() * 10 })
  }
  plant('broad', trees, 0)
  plant('fir', [[-4, 12], [9, 13], [18, -11]].map(([u, v]) => ({ at: [cu + u, cv + v] as Spot, high: 9 })), 0)
}

/** Bands of mist over the dip between the yard and the hill. */
function mist({ to, at }: Work) {
  const random = chance(5)
  const [position, normal, metres]: number[][] = [[], [], []]
  for (let i = 0; i < 22; i++) {
    const [u, v, long, high] = [(random() - 0.5) * 520, -95 - random() * 260, 90 + random() * 120, 2.2 + random() * 2.6]
    const pieces = 6
    for (let n = 0; n < pieces; n++) {
      const corner = (t: number, up: number) => {
        const [x, z] = [u + (t - 0.5) * long * 2, v + Math.sin(t * 3 + i) * 9]
        position.push(x, at(x, z) - 0.2 + up * high, z)
        normal.push(0, 1, 0)
        metres.push(t * 2 - 1, up)
      }
      const [a, b] = [n / pieces, (n + 1) / pieces]
      for (const [t, up] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) corner(t, up)
    }
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), metres: values(metres, 2) }), { name: 'own mist', frame: 'building', finish: 'mist' })
}

export function far(work: Work) {
  hedges(work)
  church(work)
  if (work.whole) mist(work)
}
