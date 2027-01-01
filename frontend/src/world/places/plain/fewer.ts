import type { PlaceDetail } from '../detail'
import type { Spot } from '../kit/building/Faces'
import { finesseOf } from '../kit/land/planting'
import type { Grove } from '../kit/land/trees'
import { type Model, type Stand, trianglesOf } from '../kit/parts'
import { grow } from '../kit/plants/kinds'
import { trianglesIn } from '../kit/shape'
import type { Building } from './read'
import { NEAR } from './town'

// What a place gives up when its map has more round about than the card may be asked for: first the small corners of houses far off, then the finer
// crowns of the farthest trees, and last those houses and trees that are least seen. Whatever is near stays as it is, and so does all that is made by hand.

/** How far a corner may stand out from the wall that takes its place, for each metre that it is away: two dots of a laptop's picture, then four, then eight. */
const SLIGHT = [0.0015, 0.003, 0.006]
/** A court this many times as wide as that is filled in. */
const COURT = 6
/** How much less is missed what stands behind nearer houses, and what lies beside what somebody sees as they arrive. */
const [HIDDEN, ASIDE] = [0.12, 0.4]
/** From the way they look, as a cosine. */
const SEEN = Math.cos(50 * Math.PI / 180)
/** Parts of the round of the horizon. */
const ROUND = 360

/** How far a spot lies from the line through two others. */
const offLine = ([x, z]: Spot, [ax, az]: Spot, [bx, bz]: Spot) => Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / (Math.hypot(bx - ax, bz - az) || 1)

/** An outline without the corners that stand out by less than this, the slightest first. */
export function plainer(outline: readonly Spot[], slight: number): Spot[] {
  const left = [...outline]
  const stands = (i: number) => offLine(left[i], left[(i + left.length - 1) % left.length], left[(i + 1) % left.length])
  const out = left.map((_, i) => stands(i))
  while (left.length > 4) {
    const i = out.reduce((least, each, at) => (each < out[least] ? at : least), 0)
    if (!(out[i] < slight)) break
    left.splice(i, 1)
    out.splice(i, 1)
    for (const beside of [(i + left.length - 1) % left.length, i % left.length]) out[beside] = stands(beside) // no other corner's neighbours changed
  }
  return left
}

const away = ([x, z]: Spot) => Math.hypot(x, z)

/** The houses, those far off with fewer corners. */
const simpler = (houses: readonly Building[], share: number) => houses.map((house) => {
  const far = away(house.middle)
  if (far < NEAR) return house
  const slight = far * share
  return { ...house, outline: plainer(house.outline, slight), yards: house.yards.filter((yard) => wide(yard) > slight * COURT).map((yard) => plainer(yard, slight)) }
})

/** The lesser side of the box round an outline. */
function wide(outline: readonly Spot[]) {
  const [xs, zs] = [0, 1].map((axis) => outline.map((spot) => spot[axis]))
  return Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs))
}

/** From where somebody arrives, and which way that is from the place. They look back along it. */
export interface Arriving { eye: readonly [x: number, y: number, z: number]; way: Spot }

/** How much somebody would miss each thing far off: how large it looks from the place itself, and less if it is hidden or beside the picture as they arrive. The nearest first go in, as they hide the others. */
function missed({ eye: [x, y, z], way }: Arriving) {
  const skyline = new Float32Array(ROUND).fill(-Infinity)
  return (at: Spot, half: number, high: number, top: number, hides: boolean) => {
    const [u, v] = [at[0] - x, at[1] - z]
    const far = Math.max(1, Math.hypot(u, v))
    const up = (top - y) / far
    const [middle, side] = [Math.atan2(v, u) / (2 * Math.PI) * ROUND, Math.atan2(half, far) / (2 * Math.PI) * ROUND]
    let seen = false
    for (let i = Math.floor(middle - side); i <= middle + side; i++) {
      const part = ((i % ROUND) + ROUND) % ROUND
      if (up <= skyline[part]) continue
      seen = true
      if (hides) skyline[part] = up
    }
    const ahead = -(u * way[0] + v * way[1]) / far > SEEN
    return high * half * 2 / Math.max(1, away(at)) ** 2 * (seen ? 1 : HIDDEN) * (ahead ? 1 : ASIDE)
  }
}

interface Round { houses: readonly Building[]; groves: readonly Grove[] }
/** The same, with fewer triangles than this if it can be helped. `town` builds houses by themselves. */
export function fitted({ houses, groves }: Round, most: number, { crowns }: Pick<PlaceDetail, 'crowns'>, arriving: Arriving, town: (houses: readonly Building[]) => { model: Model; each: number[] }) {
  const costs = new Map<string, number>()
  const cost = ({ kind, ring, sketched }: Grove) => {
    const finesse = sketched ? 'sketch' : finesseOf(ring, crowns)
    const found = costs.get(`${kind} ${finesse}`) ?? trianglesIn(grow(kind, finesse))
    costs.set(`${kind} ${finesse}`, found)
    return found
  }
  const ofTrees = (all: readonly Grove[]) => all.reduce((sum, grove) => sum + grove.stands.length * cost(grove), 0)
  let trees = ofTrees(groves)
  let built = town(houses)
  const over = () => trianglesOf(built.model) + trees - most + 1
  for (const share of SLIGHT) {
    if (over() <= 0) break
    built = town(houses = simpler(houses, share))
  }
  if (over() > 0) {
    const farthest = (a: Stand, b: Stand) => Math.hypot(b.at[0], b.at[2]) - Math.hypot(a.at[0], a.at[2])
    groves = groves.flatMap((grove): Grove[] => {
      const less = cost(grove) - cost({ ...grove, sketched: true })
      if (grove.ring || less <= 0 || over() <= 0) return [grove]
      const stands = [...grove.stands].sort(farthest)
      const some = Math.min(stands.length, Math.ceil(over() / less))
      trees -= some * less
      const parts: Grove[] = [{ ...grove, stands: stands.slice(some) }, { ...grove, sketched: true, stands: stands.slice(0, some) }]
      return parts.filter((each) => each.stands.length)
    })
  }
  if (over() <= 0) return { houses, groves, model: built.model }

  const worth = missed(arriving)
  const [x, , z] = arriving.eye
  interface Far { at: Spot; half: number; high: number; top: number; cost: number; house?: true; of: Building | Stand }
  const round: Far[] = houses.map((house, i) => ({ at: house.middle, half: Math.sqrt(house.area) * 0.6, high: house.ridge, top: house.base + house.ridge, cost: built.each[i], house: true, of: house }))
  for (const grove of groves) if (!grove.ring) for (const stand of grove.stands) {
    const [u, y, v] = stand.at
    const [broad, high] = stand.size as readonly [number, number, number]
    round.push({ at: [u, v], half: broad, high, top: y + high, cost: cost(grove), of: stand })
  }
  const from = ({ at }: Far) => Math.hypot(at[0] - x, at[1] - z)
  const far = round.sort((a, b) => from(a) - from(b)).map((each) => ({ ...each, worth: worth(each.at, each.half, each.high, each.top, !!each.house) })).filter(({ at, house }) => !house || away(at) >= NEAR)
  let less = over()
  const gone = new Set<Building | Stand>()
  for (const each of far.sort((a, b) => a.worth - b.worth)) {
    if (less <= 0) break
    gone.add(each.of)
    less -= each.cost
  }
  const left = houses.filter((house) => !gone.has(house))
  return { houses: left, groves: groves.map((grove) => ({ ...grove, stands: grove.stands.filter((stand) => !gone.has(stand)) })), model: town(left).model }
}
