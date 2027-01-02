import { CylinderGeometry, PlaneGeometry, SphereGeometry } from 'three'
import type { Ground } from './land/survey'
import type { Collector, Frame, Stand } from './parts'
import { fromGeometry, shapeOf, values } from './shape'

/** Its light, and whether it is a globe or a lantern. */
export interface Lamp { u: number; y: number; v: number; round: boolean }

/** How far the light of one reaches over the ground. */
const REACH = 6.8

/** The glass of the lamps, a soft glow about each, and its light on the ground. */
export function lampLight(to: Collector, at: Ground, lamps: Lamp[], frame: Frame = 'building') {
  const stands = (chosen: Lamp[]) => chosen.map(({ u, y, v }): Stand => ({ at: [u, y, v] }))
  const about = { frame, finish: 'lampGlass' } as const
  to.crowd(to.shape('globe', () => fromGeometry(new SphereGeometry(0.21, 10, 8), ['position', 'normal'])), stands(lamps.filter(({ round }) => round)), { ...about, name: 'lamp glass' })
  to.crowd(to.shape('lantern', () => fromGeometry(new CylinderGeometry(0.2, 0.12, 0.46, 6), ['position', 'normal'])), stands(lamps.filter(({ round }) => !round)), { ...about, name: 'lantern glass' })
  to.crowd(to.shape('glow', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), stands(lamps), { name: 'lamp glow', frame, finish: 'lampGlow' })
  const position: number[] = []
  const across: number[] = []
  for (const { u, v } of lamps) for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) {
    const [pu, pv] = [u + a * REACH, v + b * REACH]
    position.push(pu, Math.max(at(pu, pv), at(u, v)) + 0.1, pv)
    across.push(a, b)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'lamp light', frame, finish: 'lampLight' })
}
