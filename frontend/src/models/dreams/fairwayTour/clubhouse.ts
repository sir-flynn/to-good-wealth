import { Matrix4 } from 'three'
import { box } from '../../sculpt/box'
import type { BoxOptions, Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { bronze, bulb, litPaving, paleStone, WALL_WASH, warmWall } from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import { revolve } from '../../kit/turned/creased'
import { Sculptor } from '../../sculpt/Sculptor'
import { ashlar, clockFace, dressed, gilt, lead, slate, windowGlow } from './finishes'
import { balustrade, canted, chimney, gable, hippedRoof, sash } from './masonry'

const BACK = -0.62
const FLOOR_LINE = 0.29
const PARAPET = 0.55

/** One of the two glazed lanterns behind the parapet, each under its own slate cap. */
function lantern(s: Sculptor, x: number, high: boolean): void {
  box(s, [x - 0.17, x + 0.17], [PARAPET - 0.02, 0.605], [-0.44, -0.1], lead)
  box(s, [x - 0.155, x + 0.155], [0.6, 0.69], [-0.425, -0.115], warmWall)
  const panes = high ? 6 : 4
  for (let i = 0; i <= panes; i++) {
    const t = -0.155 + (0.31 * i) / panes
    for (const z of [-0.43, -0.12]) box(s, [x + t - 0.006, x + t + 0.006], [0.6, 0.69], [z, z + 0.01], dressed)
    for (const px of [x - 0.16, x + 0.15]) box(s, [px, px + 0.01], [0.6, 0.69], [-0.27 + t - 0.006, -0.27 + t + 0.006], dressed)
  }
  hippedRoof(s, [x - 0.19, x + 0.19], [0.69, 0.81], [-0.46, -0.08], 0.02, slate)
  revolve(s, [[0.022, 0.8], [0.018, 0.84], [0.028, 0.845], [0.001, 0.875]], 6, lead, new Matrix4().setPosition(x, 0, -0.27))
}

/** The bay everyone knows from the eighteenth: seven tall windows, a covered balcony above, and a pediment over all. */
function linksBay(s: Sculptor, x: number, high: boolean): void {
  canted(s, x, high)
  const half = 0.27
  // balcony floor, its balustrade and the iron columns under the pediment
  prism(s, [[x - half - 0.03, 0], [x - half - 0.03, 0.1], [x - 0.17, 0.205], [x + 0.17, 0.205], [x + half + 0.03, 0.1], [x + half + 0.03, 0]], 0.335, 0.36, dressed)
  balustrade(s, [x - 0.17, 0.195], [x + 0.17, 0.195], 0.36, high)
  for (const side of [-1, 1]) balustrade(s, [x + side * 0.17, 0.195], [x + side * (half + 0.02), 0.095], 0.36, high)
  box(s, [x - half + 0.02, x + half - 0.02], [0.36, 0.52], [0.004, 0.012], warmWall, { glow: WALL_WASH })
  for (let i = 0; i <= 4; i++) {
    const px = x - half + 0.02 + (i * (2 * half - 0.04)) / 4
    box(s, [px - 0.007, px + 0.007], [0.36, 0.53], [0.01, 0.022], bronze)
    if (i > 0 && i < 4) box(s, [px - 0.007, px + 0.007], [0.4, 0.53], [0.165, 0.179], bronze)
  }
  box(s, [x - half - 0.02, x + half + 0.02], [0.52, 0.555], [-0.02, 0.19], dressed)
  gable(s, [x - half - 0.045, x + half + 0.045], [0.55, 0.735], [-0.5, 0.2], ashlar, slate)
  // the half-moon window in the pediment
  const lunette = new Matrix4().makeRotationX(Math.PI / 2).setPosition(x, 0.6, 0.2)
  revolve(s, [[0.085, 0], [0.085, 0.006], [0.001, 0.007]], high ? 20 : 10, dressed, lunette)
  revolve(s, [[0.068, 0], [0.068, 0.009], [0.001, 0.01]], high ? 20 : 10, warmWall, lunette)
  box(s, [x - 0.1, x + 0.1], [0.51, 0.6], [0.195, 0.212], dressed)
}

/** The Royal and Ancient clubhouse seen from the links, simplified but faithful in its order of parts. Front wall on z = 0. */
export function clubhouse(into: Sculptor, place: Matrix4, high: boolean): void {
  const s = new Sculptor()
  const put = (x: Span, y: Span, z: Span, finish: Finish, options?: BoxOptions) => box(s, x, y, z, finish, options)

  put([-1.13, 1.15], [-0.06, 0.012], [BACK - 0.03, 0.05], litPaving)
  // the long two-storey range, its parapet and lanterns
  put([-1.1, -0.1], [0, PARAPET], [BACK, 0], ashlar)
  put([-1.115, -0.1], [FLOOR_LINE, FLOOR_LINE + 0.014], [BACK - 0.012, 0.012], dressed)
  put([-1.12, -0.1], [PARAPET - 0.045, PARAPET - 0.02], [BACK - 0.018, 0.018], dressed)
  balustrade(s, [-1.09, -0.004], [-0.16, -0.004], PARAPET - 0.02, high)
  balustrade(s, [-1.09, BACK + 0.01], [-1.09, -0.004], PARAPET - 0.02, high)
  for (const x of [-0.83, -0.37]) lantern(s, x, high)
  for (const [x, wide] of [[-0.86, 0.075], [-0.48, 0.035], [-0.37, 0.05], [-0.25, 0.035]]) sash(s, [x, 0.03], wide, 0.17, 0, high)
  for (const x of [-0.86, -0.37]) sash(s, [x, 0.335], 0.075, 0.13, 0, high)
  for (const z of [-0.15, -0.42]) {
    put([-1.106, -1.1], [0.05, 0.2], [z - 0.05, z + 0.05], warmWall)
    put([-1.106, -1.1], [0.34, 0.46], [z - 0.05, z + 0.05], warmWall)
  }

  linksBay(s, 0.15, high)
  // the recessed link and the slate roofs behind
  put([-0.1, 1.12], [0, 0.52], [BACK, -0.04], ashlar)
  hippedRoof(s, [0.36, 1.13], [0.52, 0.68], [BACK - 0.01, -0.03], 0.2, slate)
  sash(s, [0.55, 0.33], 0.075, 0.14, -0.04, high)
  sash(s, [0.55, 0.03], 0.05, 0.16, -0.04, high)

  // the pedimented tower with its clock, turning the corner to the front door
  put([0.68, 0.94], [0, 0.52], [-0.3, 0.02], ashlar)
  put([0.67, 0.95], [FLOOR_LINE, FLOOR_LINE + 0.014], [-0.3, 0.032], dressed)
  gable(s, [0.665, 0.955], [0.52, 0.635], [-0.4, 0.035], ashlar, slate)
  const clock = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0.81, 0.44, 0.018)
  revolve(s, [[0.058, 0], [0.058, 0.01], [0.048, 0.012]], high ? 24 : 12, gilt, clock)
  revolve(s, [[0.05, 0.009], [0.001, 0.0095]], high ? 24 : 12, clockFace, clock)
  put([0.807, 0.813], [0.44, 0.478], [0.026, 0.031], gilt)
  put([0.81, 0.836], [0.437, 0.443], [0.026, 0.031], gilt)
  sash(s, [0.81, 0.33], 0.025, 0.035, 0.02, false)

  // the entrance front, looking right
  put([1.12, 1.16], [0, 0.54], [-0.62, -0.44], ashlar)
  put([1.12, 1.16], [0, 0.54], [-0.2, -0.05], ashlar)
  put([1.12, 1.27], [0.2, 0.235], [-0.43, -0.21], dressed)
  for (const z of [-0.42, -0.24]) put([1.235, 1.26], [0, 0.2], [z, z + 0.022], dressed)
  put([1.12, 1.126], [0.01, 0.18], [-0.36, -0.28], warmWall, { glow: WALL_WASH })
  put([1.17, 1.2], [0.185, 0.2], [-0.335, -0.305], bulb)
  for (const z of [-0.38, -0.27]) put([1.12, 1.126], [0.33, 0.46], [z - 0.03, z + 0.03], warmWall)
  for (let i = 0; i < 3; i++) put([1.12, 1.3 - i * 0.02], [-0.05, -0.02 + i * 0.012], [-0.45 + i * 0.012, -0.19 - i * 0.012], paleStone)

  // the street front: two rows of windows and a plain door
  put([-1.115, 1.13], [FLOOR_LINE, FLOOR_LINE + 0.014], [BACK - 0.012, BACK + 0.01], dressed)
  for (const x of [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9]) {
    for (const [sill, height] of [[0.06, 0.15], [0.345, 0.12]]) {
      const door = x === 0 && sill < 0.1
      put([x - 0.062, x + 0.062], [door ? 0 : sill - 0.013, sill + height + 0.014], [BACK - 0.008, BACK + 0.01], dressed)
      put([x - 0.048, x + 0.048], [door ? 0.01 : sill, sill + height], [BACK - 0.011, BACK + 0.01], door ? slate : windowGlow)
    }
  }

  for (const [x, z] of [[-0.06, -0.46], [0.42, -0.3], [1.02, -0.12], [0.75, -0.5], [-0.62, -0.56]]) chimney(s, x, z, high)
  into.append(s, place)
}
