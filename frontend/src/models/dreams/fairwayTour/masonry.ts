import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import { bronze, WALL_WASH, warmWall } from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { wall } from '../../sculpt/wall'
import { ashlar, dressed, windowGlow } from './finishes'

/** A flat polygon with crisp edges, its corners listed anticlockwise as seen from outside. */
function face(s: Sculptor, corners: readonly Vector3[], finish: Finish): void {
  const normal = corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).normalize()
  const ids = corners.map((corner) => s.vertex(corner, normal, finish))
  for (let i = 1; i < ids.length - 1; i++) s.triangle(ids[0], ids[i], ids[i + 1])
}

/** A roof sloping in from all four sides, to a flat top or ridge set `inset` short of the middle. */
export function hippedRoof(s: Sculptor, x: Span, y: Span, z: Span, flat: number, finish: Finish): void {
  const deep = (z[1] - z[0]) / 2
  const middle = (z[0] + z[1]) / 2
  const [l, r] = [x[0] + deep - flat / 2, x[1] - deep + flat / 2]
  const low = [[x[0], z[1]], [x[1], z[1]], [x[1], z[0]], [x[0], z[0]]].map(([px, pz]) => new Vector3(px, y[0], pz))
  const top = [[l, flat], [r, flat], [r, -flat], [l, -flat]].map(([px, half]) => new Vector3(px, y[1], middle + half / 2))
  for (let i = 0; i < 4; i++) face(s, [low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i]], finish)
  face(s, top, finish)
}

/** A pedimented roof end: masonry triangle in front, two slate slopes behind, a dressed stone rake on its edges. */
export function gable(s: Sculptor, x: Span, y: Span, z: Span, masonry: Finish, roof: Finish): void {
  const middle = (x[0] + x[1]) / 2
  const at = (px: number, py: number, pz: number) => new Vector3(px, py, pz)
  const inner = z[1] - 0.012
  face(s, [at(x[0], y[0], inner), at(x[1], y[0], inner), at(middle, y[1], inner)], masonry)
  face(s, [at(x[1], y[0], z[0]), at(x[0], y[0], z[0]), at(middle, y[1], z[0])], masonry)
  face(s, [at(x[1], y[0], z[1]), at(x[1], y[0], z[0]), at(middle, y[1], z[0]), at(middle, y[1], z[1])], roof)
  face(s, [at(x[0], y[0], z[0]), at(x[0], y[0], z[1]), at(middle, y[1], z[1]), at(middle, y[1], z[0])], roof)
  for (const end of x) limb(s, at(end, y[0] + 0.004, z[1] - 0.004), at(middle, y[1] + 0.006, z[1] - 0.004), 0.013, 0.013, 4, dressed)
  box(s, [x[0] - 0.006, x[1] + 0.006], [y[0] - 0.012, y[0] + 0.012], [z[1] - 0.02, z[1] + 0.008], dressed)
}

/** Turned stone balusters between two rails. */
export function balustrade(s: Sculptor, from: PlanPoint, to: PlanPoint, y: number, high: boolean): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  wall(s, from, to, [y, y + 0.012], 0.022, dressed)
  wall(s, from, to, [y + 0.05, y + 0.064], 0.026, dressed)
  const count = Math.max(2, Math.round(length / (high ? 0.032 : 0.075)))
  for (let i = 0; i <= count; i++) {
    const [px, pz] = [from[0] + ((to[0] - from[0]) * i) / count, from[1] + ((to[1] - from[1]) * i) / count]
    limb(s, new Vector3(px, y + 0.01, pz), new Vector3(px, y + 0.052, pz), 0.0075, 0.005, high ? 5 : 3, dressed)
  }
}

/** A tall sash window with dressed margins, lit from inside. */
export function sash(s: Sculptor, [x, sill]: readonly [number, number], half: number, height: number, z: number, high: boolean): void {
  box(s, [x - half - 0.014, x + half + 0.014], [sill - 0.014, sill + height + 0.016], [z - 0.01, z + 0.008], dressed)
  box(s, [x - half, x + half], [sill, sill + height], [z, z + 0.0105], windowGlow)
  if (!high) return
  box(s, [x - half, x + half], [sill + height / 2 - 0.003, sill + height / 2 + 0.003], [z, z + 0.014], dressed)
  if (half > 0.06) for (const t of [-0.36, 0.36]) box(s, [x + half * t - 0.004, x + half * t + 0.004], [sill, sill + height], [z, z + 0.014], dressed)
}

/** The seven-sided room of tall windows that looks down the first and eighteenth. */
export function canted(s: Sculptor, x: number, high: boolean): void {
  const outline: PlanPoint[] = [[x - 0.27, 0], [x - 0.27, 0.075], [x - 0.15, 0.18], [x + 0.15, 0.18], [x + 0.27, 0.075], [x + 0.27, 0]]
  box(s, [x - 0.27, x + 0.27], [0, 0.55], [-0.5, 0.005], ashlar)
  const grown = (by: number): PlanPoint[] => outline.map(([px, pz]) => [x + (px - x) * (1 + by), pz * (1 + by)])
  prism(s, grown(0.03), 0, 0.045, dressed)
  prism(s, outline, 0.04, 0.3, warmWall)
  prism(s, grown(0.03), 0.285, 0.34, dressed)
  const windows = [1, 2, 3, 2, 1]
  outline.slice(0, -1).forEach((from, i) => {
    const to = outline[i + 1]
    wall(s, from, to, [0.04, 0.29], 0.006, warmWall, { glow: WALL_WASH })
    for (let k = 0; k <= windows[i]; k++) {
      const t = k / windows[i]
      const post: PlanPoint = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
      box(s, [post[0] - 0.012, post[0] + 0.012], [0.04, 0.29], [post[1] - 0.012, post[1] + 0.012], dressed)
    }
    if (high) wall(s, from, to, [0.2, 0.208], 0.014, bronze)
  })
}

/** A coped stack with a pair of pots. */
export function chimney(s: Sculptor, x: number, z: number, high: boolean): void {
  box(s, [x - 0.045, x + 0.045], [0.45, 0.8], [z - 0.03, z + 0.03], ashlar)
  box(s, [x - 0.054, x + 0.054], [0.78, 0.805], [z - 0.039, z + 0.039], dressed)
  for (const dx of [-0.02, 0.02]) limb(s, new Vector3(x + dx, 0.8, z), new Vector3(x + dx, 0.85, z), 0.013, 0.01, high ? 7 : 4, dressed)
}
