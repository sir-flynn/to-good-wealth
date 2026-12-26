import { Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { HALF_LENGTH, HALF_WIDTH, PITCH_Z } from './pitch'

/** One point of the bowl's plan: where the front row starts and which way the stand climbs. */
export interface Station {
  at: PlanPoint
  out: PlanPoint
  /** How deep the stand is here, as a share of the main stand's depth. */
  depth: number
}

const GAP = 0.075
export const FRONT_ROW: PlanPoint = [HALF_LENGTH + GAP, PITCH_Z - HALF_WIDTH - GAP]
const CORNER = 0.1
/** Ends are a little shallower than the main stand, because the plinth is square and a pitch is not. */
const END_DEPTH = 0.74

/** The front row as seen from above: down the left end, round the back, and up the right end, open towards the viewer. */
export function stations(high: boolean, front: number): Station[] {
  const [x, z] = FRONT_ROW
  const bend = high ? 7 : 4
  const right: Station[] = []
  right.push({ at: [0, z], out: [0, -1], depth: 1 })
  for (let i = 0; i <= bend; i++) {
    const t = i / bend
    const angle = t * (Math.PI / 2)
    const out: PlanPoint = [Math.sin(angle), -Math.cos(angle)]
    right.push({ at: [x - CORNER + out[0] * CORNER, z + CORNER + out[1] * CORNER], out, depth: 1 + (END_DEPTH - 1) * t * t * (3 - 2 * t) })
  }
  right.push({ at: [x, front], out: [1, 0], depth: END_DEPTH })
  const left = right.slice(1).reverse().map(({ at, out, depth }): Station => ({ at: [-at[0], at[1]], out: [-out[0], out[1]], depth }))
  return [...left, ...right]
}

/** The main stand runs straight, its upper tier reaching out over the corners. */
export function mainStand(): Station[] {
  const [x, z] = FRONT_ROW
  return [-x, 0, x].map((at): Station => ({ at: [at, z], out: [0, -1], depth: 1 }))
}

export const place = ({ at, out, depth }: Station, back: number, y: number) =>
  new Vector3(at[0] + out[0] * back * depth, y, at[1] + out[1] * back * depth)

/** Sweeps a section (distance back, height) round part of the bowl. Every facet is flat, as concrete steps are. */
export function sweep(s: Sculptor, line: readonly Station[], section: readonly (readonly [back: number, y: number])[], finish: Finish): void {
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]]
    for (let k = 0; k < section.length - 1; k++) {
      const [low, up] = [section[k], section[k + 1]]
      const corners = [place(a, ...low), place(b, ...low), place(b, ...up), place(a, ...up)]
      const normal = corners[1].clone().sub(corners[0]).cross(corners[3].clone().sub(corners[0])).normalize()
      const ids = corners.map((corner) => s.vertex(corner, normal, finish))
      s.quad(ids[0], ids[1], ids[2], ids[3])
    }
  }
}

/** The cut end of a stand: its section, filled in down to a base line. `side` is -1 for the left end of a run, 1 for the right. */
export function cutFace(s: Sculptor, station: Station, section: readonly (readonly [back: number, y: number])[], base: number, side: number, finish: Finish): void {
  const facing = new Vector3(-station.out[1] * side, 0, station.out[0] * side)
  for (let k = 0; k < section.length - 1; k++) {
    const [[b0, y0], [b1, y1]] = [section[k], section[k + 1]]
    if (b1 <= b0) continue
    const ids = [place(station, b0, base), place(station, b1, base), place(station, b1, y1), place(station, b0, y0)].map((p) => s.vertex(p, facing, finish))
    if (side > 0) s.quad(ids[0], ids[1], ids[2], ids[3])
    else s.quad(ids[3], ids[2], ids[1], ids[0])
  }
}
