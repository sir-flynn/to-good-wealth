import { type Random, seeded } from '../../../models/sculpt/random'
import { smoothstep } from '../../../environment/math'
import { STREETS, SUN } from '../light/air.glsl'

// The plan of a city that is nowhere. Metres, as seen from the balcony: it runs towards -z, to a point, with water on both sides.

export const AVENUE = { every: 132, width: 26, at: -21 }
export const STREET = { every: 82, width: 14, at: 20 }
/** The shore on each side, and the far tip. */
export const TIP = -7000
const WIDE = { near: 1750, far: 820 }
/** A boulevard that runs across the grid, and leaves a house shaped like a wedge where it meets an avenue. */
export const BOULEVARD = { from: [-153, -880], to: [-960, -2090], width: 30 } as const
export const SQUARE = { x: [-536, -298], z: [-1039, -889] } as const
export const WEDGE = { nose: [-173, -947], length: 82 } as const
export const SPIRE = { x: -560, z: -1255 } as const
/** The tower that the balcony hangs from stands clear of everything else. */
const CLEAR = { x: [-30, 110], z: [-70, 120] } as const

export const KINDS = ['far', 'plain', 'stepped', 'tank', 'court', 'glass', 'crown'] as const
export type Kind = (typeof KINDS)[number]
export interface House {
  kind: Kind
  x: number
  z: number
  wide: number
  deep: number
  tall: number
  /** Above this height, in metres from the street, the sun is not behind another house. */
  lit: number
  seed: number
  /** Which of the city's few colours it has. */
  stone: number
}

const inside = (x: number, [from, to]: readonly [number, number], room = 0) => x > from - room && x < to + room

/** How far the land goes to each side at a distance. */
export function halfWidth(z: number): number {
  const t = smoothstep(-400, TIP, z)
  const width = WIDE.near + (WIDE.far - WIDE.near) * t + 90 * Math.sin(z / 610) + 40 * Math.sin(z / 233 + 1)
  const end = Math.max(0, 1 - Math.max(0, (TIP + 900 - z) / 900) ** 2)
  return width * Math.sqrt(end)
}

/** The distance from a place to the middle of the boulevard, along which nothing is built. */
export function toBoulevard(x: number, z: number): number {
  const { from: [ax, az], to: [bx, bz] } = BOULEVARD
  const [dx, dz] = [bx - ax, bz - az]
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - ax - t * dx, z - az - t * dz)
}

const isFree = (x: number, z: number, reach: number) =>
  Math.abs(x) + reach < halfWidth(z) - 20
  && !(inside(x, CLEAR.x, reach) && inside(z, CLEAR.z, reach))
  && !(inside(x, SQUARE.x, reach * 0.6) && inside(z, SQUARE.z, reach * 0.6))
  && toBoulevard(x, z) > BOULEVARD.width / 2 + reach * 0.7
  && Math.hypot(x - WEDGE.nose[0] + 12, z - WEDGE.nose[1] + 45) > 50 + reach
  && Math.hypot(x - SPIRE.x, z - SPIRE.z) > 56 + reach

/** Whether the lens ever looks there. */
const isSeen = (x: number, z: number) => z < 130 && Math.abs(x) < 170 + Math.max(0, 60 - z) * 1.12

/** Nobody builds high in front of the table. Further off there are quarters of tall towers, and most of all at the tip. */
function heightAt(x: number, z: number, random: Random): number {
  const far = -z
  const tip = Math.exp(-(((x + 90) / 420) ** 2) - (((z + 6050) / 620) ** 2))
  const quarter = Math.exp(-(((x - 420) / 260) ** 2) - (((z + 2700) / 420) ** 2)) * 0.8 + Math.exp(-(((x + 760) / 240) ** 2) - (((z + 3600) / 380) ** 2)) * 0.7
  const low = 20 + 34 * random() + 26 * random() ** 3
  const tower = random() < 0.045 + quarter * 0.35 ? 60 + 90 * random() : 0
  const middle = far < 900 && Math.abs(x + 20) < 130 ? 0.62 : 1 // the long view down the avenue stays open
  const slant = x / (far + 1)
  if (far > 420 && far < 1010 && slant > -0.66 && slant < -0.12) return 16 + 20 * random() // and so does that of the square
  return Math.min(far < 1500 ? 190 : 430, (low + tower) * middle + quarter * 90 * random() + tip * (110 + 260 * random() ** 1.5))
}

function kindOf(tall: number, wide: number, far: number, detailed: number, random: Random): Kind {
  const pick = random()
  if (far > detailed) return tall > 130 && pick < 0.3 && far < 4200 ? 'crown' : 'far'
  if (tall > 105) return pick < 0.5 ? 'glass' : pick < 0.68 ? 'crown' : 'stepped'
  if (wide > 34 && pick < 0.3) return 'court'
  return pick < 0.5 ? 'tank' : pick < 0.72 ? 'stepped' : 'plain'
}

/** How many lots a block has across and along. They grow with the distance, as the eye can tell them apart no longer. */
const lotsAt = (far: number) => (far < 1300 ? [4, 2] : far < 2600 ? [3, 2] : far < 4300 ? [2, 1] : [1, 1]) as [number, number]

/** Every house in the city, the nearest first, so that what they hide need not be painted. */
export function* houses(most: number, detailed = 1050, seed = 20_270_102): Generator<void, House[]> {
  const random = seeded(seed)
  const all: House[] = []
  const inner = [AVENUE.every - AVENUE.width, STREET.every - STREET.width]
  for (let row = 3; row > (TIP - STREET.at) / STREET.every; row--) {
    yield
    for (let column = -15; column <= 15; column++) {
    const corner = [AVENUE.at + AVENUE.width / 2 + column * AVENUE.every, STREET.at + STREET.width / 2 + row * STREET.every]
    const [across, along] = lotsAt(-corner[1])
    for (let i = 0; i < across; i++) for (let j = 0; j < along; j++) {
      const [w, d] = [inner[0] / across, inner[1] / along]
      const [x, z] = [corner[0] + w * (i + 0.5), corner[1] + d * (j + 0.5)]
      const [gap, tall, stone, mark] = [random() * 1.6, heightAt(x, z, random), random(), random()]
      const kind = kindOf(tall, w, -z, detailed, random)
      if (!isSeen(x, z) || !isFree(x, z, Math.max(w, d) / 2)) continue
      all.push({ kind, x, z, wide: w - gap, deep: d - gap, tall, lit: 0, seed: mark, stone })
    }
    }
  }
  // what there are too many of is thinned out far away, where the haze closes the gaps
  const kept = all.length <= most ? all : thinned(all, most, random)
  kept.sort((a, b) => b.z - a.z)
  yield
  return yield* shaded(kept)
}

/** Further houses are left out first, and the ones that stay beside a gap grow into it. */
function thinned(all: House[], most: number, random: Random): House[] {
  const by = all.map(house => ({ house, rank: -house.z / 7000 * 1.3 + random() * 0.55 - (house.tall > 120 ? 0.9 : 0) })).sort((a, b) => a.rank - b.rank)
  const grow = Math.min(1.5, Math.sqrt(all.length / most))
  const kept = by.slice(0, most)
  const edge = kept.at(-1)!.rank
  for (const { house, rank } of kept) if (rank > edge - 0.55 && house.z < -1000) {
    house.wide *= grow
    house.deep *= grow
  }
  return kept.map(({ house }) => house)
}

const REACH = 330
const CELL = 110
/** Finds out for each house how high up the sun reaches it past those that stand in its light. */
function* shaded(all: House[]): Generator<void, House[]> {
  const cells = new Map<number, House[]>()
  const key = (x: number, z: number) => Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)
  for (const house of all) {
    const at = key(house.x, house.z)
    const there = cells.get(at)
    if (there) there.push(house)
    else cells.set(at, [house])
  }
  const flat = Math.hypot(SUN.x, SUN.z)
  const [sx, sz, slope] = [SUN.x / flat, SUN.z / flat, (SUN.y / flat) * 1.7] // kinder than the sun is, or hardly a roof would have any of it
  for (const [i, house] of all.entries()) {
    if (i % 250 === 0) yield
    const near = new Set<House>()
    for (let far = CELL / 2; far < REACH; far += CELL / 2) for (const each of cells.get(key(house.x + sx * far, house.z + sz * far)) ?? []) near.add(each)
    for (const other of near) {
      if (other === house) continue
      const [dx, dz] = [other.x - house.x, other.z - house.z]
      const ahead = dx * sx + dz * sz
      const aside = Math.abs(dx * sz - dz * sx)
      if (ahead > 0 && aside < (other.wide + house.wide) * 0.42) house.lit = Math.max(house.lit, other.tall - Math.max(0, ahead - other.deep / 2) * slope)
    }
  }
  return all
}

export interface Tree { x: number; z: number; size: number; seed: number }
/** Trees in the square, in loose clumps with a lawn between them, and then along the boulevard. */
export function trees(most: number): Tree[] {
  const random = seeded(70707)
  const all: Tree[] = []
  const [[x0, x1], [z0, z1]] = [SQUARE.x, SQUARE.z]
  for (let i = 0; all.length < most && i < most * 9; i++) {
    const [u, v] = [random(), random()]
    const edge = Math.min(u, 1 - u, v, 1 - v)
    const lawn = Math.hypot((u - 0.5) * 1.1, v - 0.55) < 0.24
    if (lawn || (edge > 0.14 && random() < 0.35)) continue
    all.push({ x: x0 + 4 + (x1 - x0 - 8) * u, z: z0 + 4 + (z1 - z0 - 8) * v, size: 5 + 5 * random(), seed: random() })
  }
  return all
}

export const onStreets = (y: number) => STREETS + y
