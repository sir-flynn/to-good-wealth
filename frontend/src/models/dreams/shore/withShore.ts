import { MathUtils, Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { blend } from '../../kit/shapes/surface'
import { box } from '../../sculpt/box'
import { PATTERN } from '../../sculpt/finish'
import type { ModelBuilder } from '../../sculpt/model'
import { signedNoise } from '../../sculpt/noise'
import { boulder } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { entryOf, GATE_OUT } from '../entries'
import type { SculptureId } from '../load/loadDream'
import { groundEdge } from './groundEdge'
import { highestOf, kindOf } from './kinds'
import { edgeAt, reachAt, seedOf, SHORE_FROM, smooth } from './shoreline'

const TURN = Math.PI * 2
const UNDER = -0.16
/** The height of a causeway's paving in the model's own units, and half the width of the way in. */
const PAVED = 0.2 / 1.15
const HALF_WAY = 0.34
const wetRock = { ...P.darkStone, roughness: 0.35 }

/**
 * Lays the natural shore round a sculpture: it meets the model's own ground all the way round, hides the edge of the plinth and runs down
 * into the sea. Where the dream is entered the land is pressed level and paved, from the causeway to the model's ground.
 */
function layShore(s: Sculptor, id: SculptureId, edge: (turn: number) => number, detail: Detail) {
  const { top, bank, rock, rocks, size, plant, plants } = kindOf(id)
  const high = detail === 'high'
  const [around, rows] = high ? [120, 9] : [72, 6]
  const seed = seedOf(id)
  const random = seeded(seed)
  const { side, slide, over = 0 } = entryOf(id)
  const [nx, nz] = [Math.sin((side * Math.PI) / 180), Math.cos((side * Math.PI) / 180)]
  const inside = edge(Math.atan2(nx * SHORE_FROM + nz * slide, nz * SHORE_FROM - nx * slide))
  /** How far out along the way in a point is, and how far to one side of the middle of it. */
  const onWay = (x: number, z: number) => ({ out: x * nx + z * nz, aside: Math.abs(x * nz - z * nx - slide) })
  const paving = (out: number) => MathUtils.lerp(Math.max(inside + 0.012, 0.1), PAVED, smooth(SHORE_FROM, GATE_OUT, out))

  const place = (turn: number, t: number) => {
    const { dx, dz, from, corner } = edgeAt(turn)
    const far = from + t * reachAt(turn, seed)
    const [x, z] = [dx * far, dz * far]
    const start = edge(turn) + 0.003
    const rough = Math.sin(Math.PI * Math.min(1, t * 1.05)) * (signedNoise(x * 6 + seed, z * 6) * 0.028 + signedNoise(x * 15, z * 15 + seed) * 0.014)
    const { out, aside } = onWay(x, z)
    const natural = start + (UNDER - start) * smooth(0.16 + 0.24 * corner, 1, t) + rough
    const way = out > 0 ? smooth(HALF_WAY + 0.22, HALF_WAY + 0.03, aside) * smooth(GATE_OUT + 0.25, GATE_OUT, out) : 0
    return new Vector3(x, MathUtils.lerp(natural, paving(out) - 0.03, way), z)
  }

  const ids: number[][] = []
  for (let i = 0; i <= around; i++) {
    const turn = (i / around) * TURN
    ids.push([])
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const at = place(turn, t)
      const along = place(turn + 0.01, t).sub(place(turn - 0.01, t))
      const normal = place(turn, Math.min(1, t + 0.03)).sub(place(turn, Math.max(0, t - 0.03))).cross(along).normalize()
      const bare = smooth(0.085, 0.045, at.y + signedNoise(at.x * 9, at.z * 9 + seed) * 0.03)
      // one treatment for the whole surface: between two of them the shader would pass through all the others
      const ground = { ...blend(blend(top, bank, bare), wetRock, 0.7 * smooth(0.03, 0.012, at.y)), pattern: PATTERN.plain }
      ids[i].push(s.vertex(at, normal, ground))
    }
  }
  for (let i = 0; i < around; i++) for (let j = 0; j < rows; j++) s.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j])

  // two flags to a course, from under the end of the causeway to the model's own ground
  const [first, last] = [SHORE_FROM - over - 0.01, GATE_OUT + 0.02]
  const courses = Math.max(2, Math.round((last - first) / 0.2))
  const turned = (across: number, out: number) => [nx * out + nz * across, nz * out - nx * across]
  for (let i = 0; i < courses; i++) {
    const [a, b] = [first + ((last - first) * i) / courses + 0.004, first + ((last - first) * (i + 1)) / courses - 0.004]
    const y = paving((a + b) / 2)
    for (const half of [-1, 1]) {
      const [x0, z0] = turned(slide + half * 0.006, a)
      const [x1, z1] = turned(slide + half * HALF_WAY, b)
      box(s, [Math.min(x0, x1), Math.max(x0, x1)], [y - 0.05, y], [Math.min(z0, z1), Math.max(z0, z1)], P.paleStone, high ? { bevel: 0.006 } : {})
    }
  }

  const clear = ({ x, z }: Vector3, room: number) => {
    const { out, aside } = onWay(x, z)
    return out < 0 || aside > HALF_WAY + room
  }
  const count = high ? rocks : Math.ceil(rocks / 2)
  for (let i = 0; i < count; i++) {
    const at = place(((i + random() * 0.8) / count) * TURN, 0.58 + random() * 0.4)
    const big = size * (0.45 + random() ** 2 * 1.1)
    const shape = new Vector3(big * (0.9 + random() * 0.5), big * (0.55 + random() * 0.35), big)
    if (clear(at, 0.04 + big)) boulder(s, at.setY(Math.max(0, at.y) + big * 0.16), shape, high && big > size * 0.7 ? 2 : 1, i % 4 ? rock : blend(rock, wetRock, 0.5), random)
  }
  const growing = high ? plants : Math.ceil(plants / 2)
  for (let i = 0; plant && i < growing; i++) {
    const at = place(((i + random() * 0.9) / growing) * TURN, 0.12 + random() * 0.26)
    if (clear(at, 0.12)) plant(s, at.setY(at.y - 0.005), high, random)
  }
}

/** The same sculpture on an island of its own, as it stands on its plot. Aqualot at sea needs none. */
export const withShore = (id: SculptureId, build: ModelBuilder): ModelBuilder => (id === 'aqualot-at-sea' || id === 'aqualot-afar' ? build : (solid, glass, detail) => {
  build(solid, glass, detail)
  layShore(solid, id, groundEdge(solid, highestOf(id)), detail)
})
