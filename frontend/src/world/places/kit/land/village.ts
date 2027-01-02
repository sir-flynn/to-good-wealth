import type { Site } from '../../../maps/site'
import type { Point, Spot } from '../building/Faces'
import { Kit, offset } from '../building/Kit'
import { GLAZING, wall } from '../building/Walls'
import type { Random } from '../random'

const WALLS = ['#c3ab88', '#b0977a', '#cbb698']
const SLATES = '#5d5a59'
/** Houses nearer the middle than this have windows and chimneys. */
const NEAR = 760

interface House { pts: Spot[]; low: number; base: number; top: number; eave: number; near: boolean; area: number }

const pairs = (outline: readonly number[]) => Array.from({ length: outline.length >> 1 }, (_, i): Spot => [outline[i * 2], outline[i * 2 + 1]])
const sides = (pts: readonly Spot[]) => pts.map((a, i) => [a, pts[(i + 1) % pts.length]] as const)

function readHouse([low, base, top, , , ...outline]: number[]): House | null {
  const pts = pairs(outline)
  if (pts.length < 3) return null
  const twice = sides(pts).reduce((sum, [a, b]) => sum + (a[0] * b[1] - b[0] * a[1]), 0)
  if (twice < 0) pts.reverse()
  return { pts, low, base, top, eave: base + Math.max(2.4, top * 0.62), near: Math.hypot(...pts[0]) < NEAR, area: Math.abs(twice) / 2 }
}

/** The houses round about: their outlines from the map and their heights from the survey. */
export function buildVillage({ buildings }: Pick<Site, 'buildings'>, random: Random) {
  const k = new Kit(random)
  k.group = 'village'
  for (const each of buildings) {
    const house = readHouse(each)
    if (!house) continue
    walls(k, house)
    roof(k, house)
  }
  return k.raise()
}

function walls(k: Kit, { pts, low, base, eave, near }: House) {
  const colour = WALLS[pts.length % 3]
  const storeys = eave - base > 5 ? 2 : 1
  for (const [a, b] of sides(pts)) {
    const W = wall(a, b)
    if (W.length < 0.3) continue
    k.face('harl', W, 0, W.length, low - 1, eave, 0, colour)
    const count = near && W.length > 4 ? Math.min(9, Math.floor(W.length / 3.6)) : 0
    for (let q = 0; q < count; q++) for (let f = 0; f < storeys; f++) {
      const s = (q + 0.5) * W.length / count
      k.pane(W, s - 0.62, s + 0.62, base + 0.9 + f * 2.9, Math.min(eave - 0.3, base + 2.35 + f * 2.9), 0.04, { nx: 2, ny: 1, type: GLAZING.sashes, floor: 1 })
    }
  }
}

function roof(k: Kit, { pts, base, top, eave, near, area }: House) {
  // along its longest side, and across
  let long = 0
  let d: Spot = [1, 0]
  for (const [a, b] of sides(pts)) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l > long) {
      long = l
      d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    }
  }
  const e: Spot = [-d[1], d[0]]
  const range = (way: Spot) => {
    const along = pts.map(([x, z]) => x * way[0] + z * way[1])
    return [Math.min(...along), Math.max(...along)]
  }
  const [[a0, a1], [b0, b1]] = [range(d), range(e)]
  const at = (a: number, b: number, y: number): Point => [a * d[0] + b * e[0], y, a * d[1] + b * e[1]]
  if (area / ((a1 - a0) * (b1 - b0)) > 0.8 && b1 - b0 < 26) {
    const over = 0.4
    const [m, ridge, hip] = [(b0 + b1) / 2, base + top, Math.min((b1 - b0) / 2, (a1 - a0) / 3)]
    const [first, last] = [at(a0 + hip, m, ridge), at(a1 - hip, m, ridge)]
    const [A, B, C, D] = [at(a0 - over, b1 + over, eave), at(a1 + over, b1 + over, eave), at(a1 + over, b0 - over, eave), at(a0 - over, b0 - over, eave)]
    k.quad('slate', A, B, last, first, SLATES)
    k.quad('slate', C, D, first, last, SLATES)
    k.tri('slate', B, C, last, SLATES)
    k.tri('slate', D, A, first, SLATES)
  } else { // an odd plan has slates on every side, up to a small flat top
    const round = sides(pts).reduce((sum, [a, b]) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0)
    const inset = Math.min(5.5, area / round * 1.25)
    const h = Math.max(1.2, Math.min(base + top - eave, inset * 1.05))
    k.sweep('slate', pts, [[0.45, eave - 0.05], [-inset, eave + h]], '#5b5a5e')
    k.cap('lead', offset(pts, -inset), eave + h, '#5d5b60')
  }
  if (near && area > 60) for (const share of [0.22, 0.78]) {
    const [x, , z] = at(a0 + (a1 - a0) * share, (b0 + b1) / 2, 0)
    k.box('stone', [x - 0.42, eave, z - 0.42], [x + 0.42, base + top + 0.9, z + 0.42], '#a08a70')
  }
}
