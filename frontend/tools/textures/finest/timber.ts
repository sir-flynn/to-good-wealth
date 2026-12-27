import { seeded } from '../../../src/scene/board/noise'
import { type Colour, fill, mix, shade } from './canvas'
import { layeredNoise, ramp } from './noise'

const BOARDS = 8
/** How much of a board's width is taken by the open joint and by its eased edge. */
const GAP = 0.035
const EASED = 0.1
const SCREW = { inset: 0.045, across: 0.24, radius: 0.055 }

const EARLY: Colour = [0.92, 0.82, 0.83]
const LATE: Colour = [0.52, 0.38, 0.41]
const SILVER: Colour = [0.84, 0.81, 0.89]
const JOINT: Colour = [0.09, 0.05, 0.09]
const STEEL: Colour = [0.62, 0.55, 0.62]

const distance = (a: number, b: number) => Math.sqrt(a * a + b * b)

/** Oiled hardwood decking: growth rings that arch and part round the odd knot, open pores, eased edges and countersunk screws. */
export function deck(size: number) {
  const random = seeded(17)
  const wander = layeredNoise(3, 24, 3, random)
  const fibre = layeredNoise(9, 420, 2, random)
  const pores = layeredNoise(26, 520, 2, random)
  const weather = layeredNoise(4, 14, 3, random)
  const boards = Array.from({ length: BOARDS }, () => ({
    tone: 0.8 + random() * 0.24, silver: random() * 0.35, heart: random() * 1.5 - 0.25, tilt: random() * 0.5 - 0.25, rings: 15 + random() * 12,
    knot: { x: 0.12 + random() * 0.76, y: 0.25 + random() * 0.5, size: random() > 0.62 ? 0.08 + random() * 0.07 : 0 },
  }))

  const at = (x: number, y: number) => {
    const board = boards[Math.floor(y * BOARDS) % BOARDS]
    const across = (y * BOARDS) % 1
    const edge = Math.min(across, 1 - across)
    // rings cut lengthwise: nearly straight, swelling round a knot
    const { knot, heart, tilt, rings } = board
    const near = distance((x - knot.x) * 3.2, across - knot.y)
    const pull = knot.size ? Math.exp(-near * near * 9) * knot.size * 3.4 : 0
    const depth = distance(across - heart + tilt * x + Math.sign(across - knot.y) * -pull, 0.14 + wander(x, y) * 0.16)
    const ring = (depth * rings) % 1
    const knotted = knot.size ? ramp(knot.size, knot.size * 0.6, near) : 0
    const along = (Math.min(x, 1 - x) - SCREW.inset) * BOARDS
    const screw = distance(along, edge - SCREW.across)
    return {
      board, edge, knotted, screw,
      // each ring darkens slowly and then stops short
      late: Math.max(ring ** 2.2 * (1 - ramp(0.93, 1, ring)), knotted * (0.75 + 0.25 * Math.cos(near * 130))),
      pore: ramp(0.32, 0.75, pores(x, y)),
    }
  }
  return {
    'deck-finest': fill(size, (x, y) => {
      const { board, edge, late, pore, knotted, screw } = at(x, y)
      if (edge < GAP) return JOINT
      if (screw < SCREW.radius) return shade(STEEL, 0.45 + 0.55 * ramp(SCREW.radius, SCREW.radius * 0.6, screw) * ramp(0.006, 0.016, Math.abs(screw - 0.02)))
      const wood = mix(mix(EARLY, LATE, Math.min(1, late * 0.62 + pore * 0.24 + knotted * 0.25)), SILVER, board.silver * ramp(-0.4, 0.6, weather(x, y)))
      return shade(wood, board.tone * (1 + fibre(x, y) * 0.11) * (0.7 + 0.3 * ramp(GAP, EASED * 1.3, edge)))
    }),
    'deck-finest-bump': fill(size, (x, y) => {
      const { edge, late, pore, screw } = at(x, y)
      if (screw < SCREW.radius) return 0.62
      return ramp(GAP * 0.6, EASED, edge) * (0.88 - late * 0.07 - pore * 0.09 + fibre(x, y) * 0.03)
    }),
  }
}
