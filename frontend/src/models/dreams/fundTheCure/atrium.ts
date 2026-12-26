import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { glazing } from '../../sculpt/wall'
import { CLOTHS, paper, steel } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { extrude, pitched } from '../../kit/shapes/extrude'
import { rod } from '../../kit/shapes/solids'
import { GROUND, ROOF, STOREY } from './labs'

/** The street between the two wings: stairs, bridges and a glass roof, open to the front. */
export function atrium(solid: Sculptor, glass: Sculptor, detail: Detail, outline: readonly PlanPoint[], front: readonly [PlanPoint, PlanPoint], back: number): void {
  const high = detail === 'high'
  const [left, right] = front
  prism(solid, outline, GROUND - 0.03, GROUND + 0.004, P.warmFloor)
  box(solid, [left[0], right[0]], [GROUND, ROOF], [back, back + 0.03], P.warmWall, { glow: P.WALL_WASH })
  glazing(solid, glass, left, right, [GROUND, ROOF], high ? 6 : 3, 0.01)
  glazing(solid, glass, [left[0], back], [right[0], back], [GROUND, ROOF], high ? 6 : 3, 0.01)
  for (const floor of [1, 2, 3]) box(solid, [left[0], right[0]], [GROUND + floor * STOREY - 0.055, GROUND + floor * STOREY], [back - 0.008, back + 0.02], steel)

  for (const [z, floor] of [[-0.95, 1], [-0.95, 2], [-0.3, 1], [-0.3, 2], [0.12, 2]]) {
    const y = GROUND + floor * STOREY
    box(solid, [-0.3, 0.3], [y - 0.016, y], [z - 0.06, z + 0.06], P.timberDeck)
    box(solid, [-0.3, 0.3], [y - 0.02, y - 0.015], [z - 0.05, z + 0.05], P.lampStrip)
    for (const edge of [-0.058, 0.058]) box(glass, [-0.3, 0.3], [y, y + 0.06], [z + edge - 0.002, z + edge + 0.002], P.plaster)
  }
  const treads = high ? 12 : 6
  for (let i = 0; i < treads; i++) {
    const t = i / treads
    box(solid, [-0.07, 0.07], [GROUND + t * STOREY, GROUND + t * STOREY + 0.018], [0.22 - t * 0.5, 0.22 - (t - 1.2 / treads) * 0.5], paper)
  }
  // a pitched glass roof on slim ribs, so the street shows from above
  const half = 0.33
  extrude(glass, pitched(0, half, ROOF + 0.034, ROOF + 0.15, 0.005), 'z', [back, left[1]], P.plaster)
  const ribs = high ? 12 : 4
  for (let i = 0; i <= ribs; i++) {
    const z = back + (i * (left[1] - back)) / ribs
    for (const side of [-1, 1]) rod(solid, [side * half, ROOF + 0.038, z], [0, ROOF + 0.154, z], 0.005, P.plaster, 4)
  }
  rod(solid, [0, ROOF + 0.155, back], [0, ROOF + 0.155, left[1]], 0.007, P.plaster, 4)

  // the way in
  box(solid, [-0.3, 0.3], [GROUND + 0.2, GROUND + 0.22], [left[1] - 0.02, left[1] + 0.17], P.plaster)
  box(solid, [-0.28, 0.28], [GROUND + 0.194, GROUND + 0.201], [left[1], left[1] + 0.15], P.lampStrip)
  for (const x of [-0.27, 0.27]) rod(solid, [x, 0.09, left[1] + 0.14], [x, GROUND + 0.2, left[1] + 0.14], 0.007, P.bronze)
  const walkers: [number, number, number, number][] = [[-0.12, 0, 0.3, 0.2], [0.14, 1, -0.3, 1.4], [-0.1, 2, 0.12, 2.6], [0.12, 0, -0.5, 3]]
  walkers.slice(0, high ? 4 : 1).forEach(([x, floor, z, yaw], i) =>
    person(solid, detail, { at: [x, GROUND + floor * STOREY + 0.004, z], height: 0.14, yaw, top: i % 2 ? paper : CLOTHS[i], kind: i }))
}
