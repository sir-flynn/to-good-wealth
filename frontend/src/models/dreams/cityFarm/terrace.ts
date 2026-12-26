import { CylinderGeometry, Matrix4 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { finish } from '../../sculpt/finish'
import { sash } from '../../kit/buildings/litSash'
import { clayCloth, iron, litWindow, ochreCloth, plumCloth, sageCloth, slate, slateBlue } from '../../kit/finishes'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { extrude } from '../../kit/shapes/extrude'
import { drum } from '../../kit/shapes/solids'

const stock = finish('#a58a78', 0.9, { pattern: 1 })
const [WIDE, DEEP] = [0.54, 0.46]
const PARAPET = 0.74
const DOORS = [plumCloth, slateBlue, clayCloth, sageCloth, ochreCloth]

function house(s: Sculptor, detail: Detail, index: number): void {
  const high = detail === 'high'
  const w = WIDE / 2
  box(s, [-w, w], [0, 0.6], [-DEEP, 0], stock)
  box(s, [-w, w], [0.6, PARAPET], [-0.035, 0], stock)
  box(s, [-w, w], [PARAPET, PARAPET + 0.016], [-0.042, 0.01], P.paleStone)
  box(s, [-w, w], [0.63, 0.65], [0, 0.014], P.paleStone)
  box(s, [-w, w], [0, 0.29], [0, 0.004], P.plaster)
  box(s, [-w, w], [0.29, 0.303], [0, 0.012], P.paleStone)
  // the London roof: two slopes falling to a gutter in the middle, hidden behind the parapet
  extrude(s, [[-w + 0.003, 0.59], [w - 0.003, 0.59], [w - 0.003, 0.71], [0, 0.625], [-w + 0.003, 0.71]], 'z', [-DEEP, -0.035], stock, slate)

  const doorway = -w + 0.11
  box(s, [doorway - 0.05, doorway + 0.05], [0, 0.026], [0, 0.05], P.paleStone)
  box(s, [doorway - 0.05, doorway + 0.05], [0, 0.245], [0, 0.012], P.paleStone)
  panel(s, [doorway - 0.036, doorway + 0.036], [0.026, 0.18], 0.014, DOORS[index % 5])
  const fanlight = new CylinderGeometry(0.036, 0.036, 0.004, high ? 12 : 8, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2)
  s.add(fanlight, litWindow, new Matrix4().makeRotationZ(Math.PI).setPosition(doorway, 0.19, 0.013))
  if (high) for (const y of [0.05, 0.115]) for (const x of [-0.026, 0.004]) panel(s, [doorway + x, doorway + x + 0.022], [y, y + 0.045], 0.0155, iron)

  // a bay on the ground floor, two sashes above
  const bay = 0.09
  extrude(s, [[bay - 0.12, 0.02], [bay + 0.12, 0.02], [bay + 0.12, 0.25], [bay - 0.12, 0.25]], 'z', [0, 0.045], P.paleStone)
  sash(s, detail, { at: [bay, 0.075, 0.045], width: 0.19, height: 0.14, dim: index % 3 === 1 })
  box(s, [bay - 0.13, bay + 0.13], [0.25, 0.268], [0, 0.058], slate)
  for (const [i, x] of [-0.13, 0.13].entries()) sash(s, detail, { at: [x, 0.375, 0], width: 0.11, height: 0.17, lights: 2, dim: (index * 2 + i) % 3 === 0 })
  placed(s, stand([0, 0, -DEEP], { yaw: Math.PI }), (back) => {
    for (const x of [-0.13, 0.13]) for (const y of [0.1, 0.375]) sash(back, detail, { at: [x, y, 0], width: 0.11, height: 0.16, lights: 2, dim: (index + (y > 0.2 ? 1 : 0)) % 2 === 0 })
  })

  // the chimney stack stands on the wall shared with next door
  box(s, [w - 0.045, w + (index === 4 ? 0 : 0.045)], [0.6, 0.9], [-0.33, -0.12], stock)
  box(s, [w - 0.055, w + (index === 4 ? 0.01 : 0.055)], [0.875, 0.895], [-0.34, -0.11], P.paleStone)
  for (let i = 0; i < (high ? 5 : 2); i++) drum(s, [w - 0.004, 0.9, -0.3 + i * (high ? 0.0375 : 0.12)], 0.014, 0.011, 0.05, 6, i % 2 ? P.sandstone : clayCloth)
}

/** A row of East London terraced houses, facing +z, its middle at the origin. */
export function terraceRow(s: Sculptor, detail: Detail): void {
  for (let i = 0; i < 5; i++) placed(s, stand([(i - 2) * WIDE, 0, 0]), (p) => house(p, detail, i))
  // the end walls rise past the roof slates
  for (const x of [-2.5 * WIDE, 2.5 * WIDE]) box(s, [x - 0.012, x + 0.012], [0.58, PARAPET - 0.01], [-DEEP - 0.002, -0.03], stock)
}
