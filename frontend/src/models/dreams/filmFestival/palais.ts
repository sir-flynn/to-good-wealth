import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { glazing } from '../../sculpt/wall'
import { sashWindow } from '../../kit/buildings/sashWindow'
import { panel } from '../../kit/placing/panel'
import { facing, placer } from '../../kit/placing/placer'
import { upright } from '../../kit/shapes/upright'
import { black, curtainWall, joint, render, soffit, steel } from './finishes'
import { STAIR } from './stairPlan'

const BACK = -1.4

/** The glass hall beside the steps, its whole front leaning back like a drawn blind. */
function glassHall(s: Sculptor, high: boolean): void {
  const [x0, x1] = [-1.4, STAIR.left - 0.06]
  const foot = new Vector3(0, 0.1, -0.12)
  const head = new Vector3(0, 1.2, -0.62)
  // drawn from the side: a wedge with the raked glass at its front
  const side = facing(x0, 0, Math.PI / 2)
  upright(s, [[-foot.z, foot.y], [-BACK, foot.y], [-BACK, head.y], [-head.z, head.y]], 0, x1 - x0, curtainWall, side)

  const lean = Math.atan2(head.z - foot.z, head.y - foot.y)
  const height = Math.hypot(head.z - foot.z, head.y - foot.y)
  const face = new Matrix4().makeRotationX(lean).setPosition(0, foot.y, foot.z)
  const columns = high ? 14 : 7
  const rows = high ? 9 : 5
  for (let i = 0; i <= columns; i++) {
    const x = x0 + ((x1 - x0) * i) / columns
    box(s, [x - 0.004, x + 0.004], [0, height], [-0.004, 0.01], steel, { matrix: face })
  }
  for (let i = 0; i <= rows; i++) {
    const y = (height * i) / rows
    box(s, [x0, x1], [y - 0.004, y + 0.004], [-0.004, 0.008], steel, { matrix: face })
  }
  // the same grid carries on round the open end of the hall
  const end = facing(x0, 0, -Math.PI / 2)
  const rake = (y: number) => foot.z + ((head.z - foot.z) * (y - foot.y)) / (head.y - foot.y)
  for (let i = 1; i < rows; i++) {
    const y = foot.y + ((head.y - foot.y) * i) / rows
    panel(s, [BACK, rake(y)], [y - 0.003, y + 0.003], 0.002, steel, end)
  }
  for (let i = 1; i < 6; i++) {
    const z = BACK + i * 0.2
    const top = z < head.z ? head.y : foot.y + ((head.y - foot.y) * (foot.z - z)) / (foot.z - head.z)
    panel(s, [z - 0.003, z + 0.003], [foot.y, top], 0.002, steel, end)
  }
  // floors behind the glass show as bands of light
  const floors = high ? 3 : 2
  for (let i = 0; i < floors; i++) {
    const y = height * (0.13 + i * 0.32)
    box(s, [x0 + 0.02, x1 - 0.02], [y, y + 0.035], [0.001, 0.004], P.warmCeiling, { matrix: face })
  }
  placer(s, high ? 0.006 : 0)([x0 - 0.02, x1], [head.y, head.y + 0.05], [BACK, head.z + 0.05], render)
}

/** The deep white canopy: a great box reaching out over the head of the steps, coffered and lit underneath. */
function canopy(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.008 : 0)
  const [x0, x1] = [STAIR.left - 0.06, 1.3]
  const side = facing(x0, 0, Math.PI / 2)
  // its underside climbs towards the front so the doors stay in view
  upright(s, [[0.12, 1.12], [0.85, 0.99], [-BACK, 0.99], [-BACK, 1.5], [0.12, 1.5]], 0, x1 - x0, render, side)
  put([x0 - 0.01, x1 + 0.01], [1.5, 1.53], [BACK, -0.11], render)
  put([-1.0, 0.7], [1.25, 1.42], [BACK, -0.95], render)

  // cladding joints, and slit windows for the offices behind the auditorium
  const flank = facing(x1, 0, Math.PI / 2)
  for (const z of [0.4, 0.68, 0.96, 1.24]) panel(s, [z - 0.002, z + 0.002], [1.12, 1.5], 0.002, joint, flank)
  panel(s, [0.12, -BACK], [1.298, 1.302], 0.002, joint, flank)
  for (let i = 0; i < 4; i++) sashWindow(s, flank, { x: 0.68 + i * 0.18, y: 0.66, width: 0.09, height: 0.2, frame: steel, bars: [1, 0] })
  const rear = facing(0, BACK, Math.PI)
  for (let i = 0; i < 9; i++) for (const y of [0.42, 0.78]) sashWindow(s, rear, { x: -1.18 + i * 0.295, y, width: 0.16, height: 0.17, frame: steel, bars: [1, 0] })
  // machinery on the roof, screened by louvres
  for (let i = 0; i < 6; i++) put([0.86, 1.2], [1.53 + i * 0.018, 1.541 + i * 0.018], [-1.3, -0.98], joint)
  put([0.88, 1.18], [1.53, 1.63], [-1.28, -1.0], render)

  const tilt = Math.atan2(0.13, 0.73)
  const under = new Matrix4().makeRotationX(tilt).setPosition(0, 1.12, -0.12)
  const bays = 4
  const width = (x1 - x0 - 0.06) / bays
  for (let i = 0; i < bays; i++) {
    const x = x0 + 0.04 + i * width
    box(s, [x, x + width - 0.03], [-0.004, 0.004], [-0.62, -0.06], soffit, { matrix: under })
    const slats = high ? 12 : 5
    for (let k = 0; k < slats; k++) {
      const z = -0.6 + (k * 0.53) / slats
      box(s, [x, x + width - 0.03], [-0.014, -0.004], [z, z + 0.012], render, { matrix: under })
    }
    for (const z of [-0.48, -0.2]) box(s, [x + width / 2 - 0.03, x + width / 2], [-0.02, -0.01], [z, z + 0.03], P.bulb, { matrix: under })
  }
}

/** The auditorium doors at the head of the steps, and the solid block that carries the canopy at the right. */
export function palais(s: Sculptor, glass: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.006 : 0)
  glassHall(s, high)
  canopy(s, high)
  put([STAIR.left - 0.06, 1.3], [0.09, STAIR.landing], [BACK, -0.98], render)
  put([STAIR.left, 1.2], [STAIR.landing, 0.995], [BACK + 0.02, -1.08], P.warmWall, { bevel: 0, glow: P.WALL_WASH })
  put([STAIR.left - 0.06, 1.3], [STAIR.landing, 1.0], [BACK, BACK + 0.015], render)
  put([1.2, 1.3], [STAIR.landing, 1.0], [BACK, -1.05], render)
  put([STAIR.left, STAIR.right], [0.93, 0.99], [-1.08, -0.97], black)
  glazing(s, glass, [STAIR.left, -0.98], [STAIR.right, -0.98], [STAIR.landing, 0.93], high ? 12 : 6)
  put([STAIR.right + 0.05, 1.3], [0.09, 1.0], [-1.1, -0.5], render)
  put([STAIR.right + 0.05, 1.3], [0.09, 0.3], [-0.5, -0.12], render)
  // a planted terrace steps down beside the stairs
  put([STAIR.right + 0.07, 1.28], [0.3, 0.31], [-0.48, -0.14], P.darkStone, { bevel: 0 })
  put([1.0, 1.27], [0.42, 0.7], [-0.5, -0.496], curtainWall, { bevel: 0 })
}
