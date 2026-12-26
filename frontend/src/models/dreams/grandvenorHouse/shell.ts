import { Matrix4, SphereGeometry, Vector3 } from 'three'
import { facing, placer } from '../../kit/placing/placer'
import { turned } from '../../kit/turned/smooth'
import type { Sculptor } from '../../sculpt/Sculptor'
import { ballFinial, cornice, rustication, sash } from './details'
import * as F from './finishes'
import { BACK, CORNICE, FRONT, GROUND, HALF, LOWER, PARAPET, UPPER, WING } from './plan'

function chimney(s: Sculptor, x: number, z: number, high: boolean): void {
  const put = placer(s, high ? 0.003 : 0)
  put([x - 0.05, x + 0.05], [CORNICE, 1.13], [z - 0.035, z + 0.035], F.redBrick)
  put([x - 0.06, x + 0.06], [1.13, 1.146], [z - 0.045, z + 0.045], F.portland)
  for (const across of [-0.022, 0.022]) turned(s, [[0.013, 1.146], [0.011, 1.176], [0.014, 1.182], [0.001, 1.182]], new Vector3(x + across, 0, z), high ? 8 : 5, F.rubbedBrick)
}

function wing(s: Sculptor, side: 1 | -1, high: boolean): void {
  const put = placer(s, high ? 0.003 : 0)
  const [back, front] = WING.z
  const x = [side * (HALF - 0.02), side * WING.out].sort((a, b) => a - b) as [number, number]
  put(x, [0.06, WING.parapet], [back, front], F.redBrick)
  put([x[0] + 0.03, x[1] - 0.03], [WING.parapet - 0.02, WING.parapet + 0.003], [back + 0.03, front - 0.03], F.lead, { bevel: 0 })
  for (const [face, way] of [[facing(0, front, 0), 1], [facing(0, back, Math.PI), -1]] as const) {
    const out = side * way
    for (const floor of [LOWER, { ...UPPER, y: UPPER.y - 0.04 }]) sash(s, face, out * 1.145, floor, high, { width: 0.088 })
    rustication(s, face, out * WING.out, out > 0 ? -1 : 1, [GROUND, WING.cornice - 0.06], high)
    cornice(s, face, out > 0 ? [HALF, WING.out] : [-WING.out, -HALF], WING.cornice, high)
  }
  const outer = facing(side * WING.out, (back + front) / 2, (side * Math.PI) / 2)
  const half = (front - back) / 2
  for (const along of [-0.12, 0.12]) for (const floor of [LOWER, { ...UPPER, y: UPPER.y - 0.04 }]) sash(s, outer, along, floor, high, { width: 0.088 })
  for (const end of [-1, 1] as const) rustication(s, outer, end * half, end > 0 ? -1 : 1, [GROUND, WING.cornice - 0.06], high)
  cornice(s, outer, [-half, half], WING.cornice, high)
}

/** The brick body of the house, its two set-back wings, and everything behind the parapet. */
export function shell(s: Sculptor, glass: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.004 : 0)
  put([-HALF, HALF], [0.06, CORNICE], [BACK, FRONT], F.redBrick)
  put([-HALF + 0.05, HALF - 0.05], [CORNICE - 0.01, CORNICE + 0.012], [BACK + 0.05, FRONT - 0.05], F.lead, { bevel: 0 })
  // the parapet stands a little back from the cornice, capped in stone
  const rim = [[[-HALF + 0.01, HALF - 0.01], [FRONT - 0.05, FRONT - 0.01]], [[-HALF + 0.01, HALF - 0.01], [BACK + 0.01, BACK + 0.05]],
    [[-HALF + 0.01, -HALF + 0.05], [BACK + 0.05, FRONT - 0.05]], [[HALF - 0.05, HALF - 0.01], [BACK + 0.05, FRONT - 0.05]]] as const
  for (const [x, z] of rim) {
    put(x, [CORNICE - 0.01, PARAPET - 0.012], z, F.redBrick, { bevel: 0 })
    put([x[0] - 0.006, x[1] + 0.006], [PARAPET - 0.012, PARAPET], [z[0] - 0.006, z[1] + 0.006], F.portland)
  }
  for (const side of [-1, 1] as const) {
    const flank = facing(side * HALF, (FRONT + BACK) / 2, (side * Math.PI) / 2)
    const half = (FRONT - BACK) / 2
    cornice(s, flank, [-half, half], CORNICE, high, true)
    wing(s, side, high)
    chimney(s, side * 0.5, -0.42, high)
    for (const [x, z] of [[1.0, FRONT - 0.03], [0.6, FRONT - 0.03], [1.0, BACK + 0.03], [0.42, BACK + 0.03]]) ballFinial(s, side * x, PARAPET, z, 0.026, high)
  }
  // a glazed oval dome lights the staircase
  put([-0.17, 0.17], [CORNICE, CORNICE + 0.045], [-0.78, -0.56], F.portland)
  const dome = new Matrix4().makeScale(0.15, 0.07, 0.095).setPosition(0, CORNICE + 0.045, -0.67)
  glass.add(new SphereGeometry(1, high ? 16 : 8, high ? 5 : 3, 0, Math.PI * 2, 0, Math.PI / 2), F.portland, dome)
  put([-0.13, 0.13], [CORNICE + 0.045, CORNICE + 0.049], [-0.745, -0.595], F.pane, { bevel: 0 })
}
