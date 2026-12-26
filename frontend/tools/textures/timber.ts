import { seeded } from '../../src/scene/board/noise'
import { cached, paint, type Shade } from './field'
import { tilingNoise } from './noise'

const BOARDS = 8
const GAP = 0.04
const RED_BROWN: Shade = [0.92, 1.16, 1.12]
/** Screws hold each board to a joist near both ends: how far in, and their radius, in boards. */
const SCREW = { inset: 0.045, across: 0.24, radius: 0.052 }

/** Many times faster than Math.hypot, which guards against sizes never met here. */
const distance = (a: number, b: number) => Math.sqrt(a * a + b * b)

/** Eased decking: long grain and the odd arched figure in each board, a gap between them, and a pair of screws at each end. */
export function deck(size: number) {
  const random = seeded(11)
  const fibre = tilingNoise(160, random)
  const streak = tilingNoise(40, random)
  const bend = tilingNoise(5, random)
  const boards = Array.from({ length: BOARDS }, () => ({ tone: 0.8 + random() * 0.2, slide: random(), heart: random() * 0.9 - 0.45 }))

  const locate = (y: number) => {
    const board = Math.floor(y * BOARDS) % BOARDS
    return { board: boards[board], across: (y * BOARDS) % 1 }
  }
  const grain = cached(size, (x, y) => {
    const { board: { slide, heart }, across } = locate(y)
    const u = x * 0.2 + slide
    // rings cut lengthwise: straight lines that arch where the board passes near the heart of the tree
    const depth = distance(across - 0.5 - heart, (bend(u, y) - 0.5) * 0.9)
    const rings = 0.5 + 0.5 * Math.cos(depth * 46 + streak(u, y) * 3)
    return rings ** 2 * 0.55 + fibre(x * 0.05 + slide, y) * 0.45
  })
  const gap = (y: number) => {
    const { across } = locate(y)
    return Math.min(across, 1 - across)
  }
  const screw = (x: number, y: number) => {
    const { across } = locate(y)
    const along = (Math.min(x, 1 - x) - SCREW.inset) * BOARDS
    return distance(along, Math.min(across, 1 - across) - SCREW.across) < SCREW.radius
  }
  const eased = (y: number) => Math.min(1, gap(y) / 0.1)
  return {
    'deck': paint(size, (x, y) => {
      if (gap(y) < GAP) return 0.2
      if (screw(x, y)) return 0.42
      return locate(y).board.tone * (0.99 - grain(x, y) * 0.24) * (0.86 + 0.14 * eased(y))
    }, RED_BROWN),
    'deck-bump': paint(size, (x, y) => (screw(x, y) ? 0.6 : eased(y) * 0.86 - grain(x, y) * 0.1)),
  }
}
