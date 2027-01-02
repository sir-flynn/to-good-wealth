import { tinted } from '../../kit/land/planting'
import type { Kind } from '../../kit/plants/kinds'
import { chance } from '../../kit/random'
import type { Point, Spot } from '../../kit/building/Faces'
import { oval } from '../curves'
import type { Work } from '../kind'
import { GATE, LANE, LAWN, READER } from './measures'
import { pines, type PineSpot } from './pine'
import { offDrive } from './grounds'
import { inhabited } from './neighbours'

/** The pines that everybody sees: two that lean over the house from behind, and loose threes about the lawns, as u, v, height and form. */
const HOUSE: readonly (readonly [u: number, v: number, high: number, form: number, turn: number])[] = [[-15.6, -11.5, 27, 1, 1.2], [14.2, -12.8, 24, 0, 2.6]]
/** Where crowns break up the last of the sun on its way past the house to the lawn before it. */
const SCREEN: readonly Spot[] = [[-27.5, -36], [-33, -41.5], [-30, -50], [-37.5, -54]]
/** Where loose threes stand about the lawns: a pine in the middle of each, and two at its sides by so many degrees. */
const GROUPS = [
  { u: -29.6, v: 7, turn: 200 }, { u: -33.6, v: 18.6, turn: 96 }, { u: 27.6, v: 9.6, turn: 20 }, { u: -26.6, v: -16.6, turn: 300 }, { u: 25.6, v: -19.4, turn: 130 }, { u: 25.6, v: 36.4, turn: 70 }, { u: -17.4, v: 39.6, turn: 250 },
] as const
/** What stays open: the lawns, the drive, the lane, and the way the evening sun comes past the left of the house. */
function open(u: number, v: number, high: number) {
  if (inhabited(u, v)) return true
  if (v > -1 && v < 46 && Math.abs(u) < 22 + Math.min(3, v * 0.1)) return true
  if (v <= 2 && v > LAWN.to - 3 && Math.abs(u) < 19.5) return true
  if (v > 44 && offDrive(u, v) < 7) return true
  if (Math.abs(v - LANE) < 5.5 || Math.abs(v - GATE.v) < 2.4 || (v > GATE.v && v < LANE && Math.abs(u - GATE.u) < 24)) return true
  if (Math.hypot(u - READER[0], v - READER[1]) < (high < 8 ? 7 : 3.4)) return true
  const sun = (u - 8) * -0.92 + (v - 50) * 0.39 // metres to the side of the line from the gate to the sun
  return v < 0 && Math.abs(sun) < 2.6 && high > 9 && Math.hypot(u, v) < 90
}

type Tree = Parameters<Work['plant']>[1][number]

export function wood(work: Work) {
  const { plant, at, flowers, whole, detail, k } = work
  const random = chance(1907)
  const few = !detail.shadows
  pines(work, HOUSE.map(([u, v, high, form, turn]) => ({ at: [u, v], high, form, turn })), 3)
  const threes = GROUPS.flatMap(({ u, v, turn }) => [0, 1, 2].map((n): PineSpot => {
    const [a, r] = [(turn + n * 180) * Math.PI / 180, n ? 4.6 + random() * 2.4 : 0]
    return { at: [u + Math.sin(a) * r, v + Math.cos(a) * r], high: 20.5 + random() * 6.5 }
  }))
  // those that stand nearest to whoever arrives have every needle
  const near = threes.toSorted((p, q) => Math.hypot(p.at[0] - GATE.u, p.at[1] - 54) - Math.hypot(q.at[0] - GATE.u, q.at[1] - 54))
  pines(work, near.slice(0, few ? 5 : 6), 3)
  pines(work, [...near.slice(few ? 5 : 6), ...SCREEN.map((at): PineSpot => ({ at, high: 22 + random() * 4 }))], 2)

  const taken: Spot[] = [...HOUSE.map(([u, v]): Spot => [u, v]), ...threes.map(({ at: [u, v] }): Spot => [u, v]), ...SCREEN]
  const rings: PineSpot[][] = [[], [], []]
  const others = new Map<`${Kind} ${0 | 1 | 2}`, Tree[]>()
  const put = (kind: Kind, ring: 0 | 1 | 2, tree: Tree) => others.set(`${kind} ${ring}`, [...(others.get(`${kind} ${ring}`) ?? []), tree])
  /** Trees stand in loose groups, each about a spot of its own. */
  const grove = (from: number, to_: number, groups: number, apart: number, ring: 0 | 1 | 2) => {
    for (let i = 0; i < groups; i++) {
      const [a, r] = [random() * Math.PI * 2, Math.sqrt(from ** 2 + random() * (to_ ** 2 - from ** 2))]
      const many = 2 + Math.floor(random() * 3)
      for (let n = 0; n < many; n++) {
        const [u, v] = [Math.sin(a) * r + (random() - 0.5) * 15, 4 + Math.cos(a) * r + (random() - 0.5) * 15]
        const [sort, t] = [random(), random()]
        const high = sort < 0.66 ? 19 + t * 9 : sort < 0.8 ? 12 + t * 5 : sort < 0.92 ? 11 + t * 6 : 4 + t * 4
        // within the ring on which a hand turns the camera round the house nothing stands that has leaves as low as its lens
        if (sort >= 0.66 && Math.hypot(u, v - 5) < 62) continue
        if (open(u, v, high) || taken.some(([p, q]) => Math.hypot(p - u, q - v) < apart)) continue
        taken.push([u, v])
        if (sort < 0.66 || ring === 0 || (few && sort < 0.92)) rings[ring].push({ at: [u, v], high })
        else if (sort < 0.8) put('birch', ring, { at: [u, v], high, wide: high * 0.2, tint: tinted(random, [0.92, 1, 0.8]) })
        else if (sort < 0.92) put('broad', ring, { at: [u, v], high, tint: tinted(random, [0.86, 0.94, 0.8]) })
        else put('magnolia', ring, { at: [u, v], high, wide: high * 0.34, tint: tinted(random, [0.62, 0.78, 0.7]) }) // hollies
      }
    }
  }
  grove(25, 50, few ? 13 : 16, 4.2, 1)
  grove(50, 150, few ? 48 : 118, 4.6, 1)
  grove(150, 420, few ? 135 : whole ? 520 : 400, 7.5, 0)
  rings.forEach((spots, ring) => pines(work, spots, ring as 0 | 1 | 2))
  put('broad', 2, { at: [-19.2, 29], high: 12, wide: 5, tint: tinted(random, [0.95, 1, 0.8]) }) // the oak on the lawn
  for (const [key, trees] of others) {
    const [kind, ring] = key.split(' ') as [Kind, string]
    plant(kind, trees, Number(ring) as 0 | 1 | 2)
  }

  // banks of rhododendron at the edges of the lawns, some of them in flower
  const banks = [
    ...oval([0, 16], 32, 31, -148, -22, 11), ...oval([0, 16], 32, 30.5, 24, 148, 11), // about the lawns before the house
    ...[-1, 1].flatMap((side) => [0, 1, 2, 3].map((i): Spot => [side * 22.4, LAWN.from - 14 - i * 9])), ...[-14, -8, -3, 4, 9, 15].map((u): Spot => [u, LAWN.to - 5]), // and behind the hedges of the garden
  ].map(([u, v]): Spot => [u + random() * 2.4 - 1.2, v + random() * 2.4 - 1.2]).filter(([u, v]) => Math.hypot(u - READER[0], v - READER[1]) > 11 && offDrive(u, v) > 6 && Math.abs(v - GATE.v) > 1.6)
  const shrubs = banks.map(([u, v], i) => ({ u, v, high: 2.6 + random() * 1.5, blooms: i % 3 !== 1 }))
  plant('laurel', shrubs.map(({ u, v, high }): Tree => ({ at: [u, v], high, wide: high * 0.66, tint: tinted(random, [0.78, 0.92, 0.9]) })), whole ? 2 : 1)
  flowers(shrubs.filter(({ blooms }) => blooms).flatMap(({ u, v, high }) => Array.from({ length: whole ? 16 : 5 }, () => {
    const [a, up] = [random() * 6.3, 0.35 + random() * 0.6]
    const by = high * 0.64 * Math.sqrt(1 - (up * 0.92) ** 2)
    return { at: [u + Math.sin(a) * by, v + Math.cos(a) * by] as const, y: at(u, v) + up * high, size: 0.46 + random() * 0.3, colour: ['#b98ac4', '#a873b4', '#cba3cf'][Math.floor(random() * 3)] }
  })), 'flower', true)

  // hollies, young birches and more rhododendron deeper in, so that nobody looks out of the wood between its stems
  const deep = Array.from({ length: whole ? 160 : few ? 60 : 110 }, (_, i) => {
    const [a, r] = [i * 239.996e-2, 58 + random() * 120]
    return { u: Math.sin(a) * r, v: 4 + Math.cos(a) * r, high: 2.6 + random() * 3.6 }
  }).filter(({ u, v, high }) => !open(u, v, high))
  plant('bush', deep.map(({ u, v, high }): Tree => ({ at: [u, v], high, wide: high * (0.7 + random() * 0.5), tint: tinted(random, [0.62, 0.8, 0.72]) })), 0)

  // young bracken and heather on the floor of the wood
  const fern = ['#5f7038', '#6b7238', '#52642f', '#766a3c']
  const many = whole ? 700 : detail.shadows ? 300 : 120
  const ferns = Array.from({ length: many }, () => {
    const [a, r] = [random() * 6.3, 22 + random() ** 0.8 * 58]
    return { u: Math.sin(a) * r, v: 4 + Math.cos(a) * r }
  }).filter(({ u, v }) => !open(u, v, 1) && Math.hypot(u / 40, (v - 16) / 30) > 1 && Math.hypot(u - READER[0], v - READER[1]) > 6)
  flowers(ferns.map(({ u, v }) => ({ at: [u, v] as const, y: at(u, v) + 0.12, size: 0.7 + random() * 0.9, colour: fern[Math.floor(random() * 4)] })), 'hedge', true)

  // the wood beyond, which closes every gap: round dark crowns in a ring, one before another and no two as high
  const crowns = few ? 72 : 170
  for (let i = 0; i < crowns; i++) {
    const [turn, r] = [(i + random() * 0.6) / crowns * Math.PI * 2, 196 + (i % 3) * 34 + random() * 16]
    const [u, v] = [Math.sin(turn) * r, 4 + Math.cos(turn) * r]
    const [half, high, y] = [8 + random() * 5, 9 + random() * 8, at(u, v)]
    const edge = (t: number): Point => [u + Math.cos(turn) * Math.cos(t) * half, y + Math.sin(t) ** 0.72 * high, v - Math.sin(turn) * Math.cos(t) * half]
    const n = 6
    const tone = ['#3d4c33', '#35432f', '#46523a'][i % 3]
    k.quad('farWood', [edge(0)[0], y - 9, edge(0)[2]], [edge(Math.PI)[0], y - 9, edge(Math.PI)[2]], [edge(Math.PI)[0], y, edge(Math.PI)[2]], [edge(0)[0], y, edge(0)[2]], tone)
    for (let m = 0; m < n; m++) k.tri('farWood', [u, y, v], edge(m / n * Math.PI), edge(Math.min(Math.PI, (m + 1) / n * Math.PI)), tone)
  }
}
