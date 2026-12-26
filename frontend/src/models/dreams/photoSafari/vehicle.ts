import { CylinderGeometry, Euler, SphereGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { silhouette } from '../../kit/people/silhouette'
import { place } from '../../kit/placing/place'
import { slab } from '../../kit/shapes/slab'
import { canvas, canvasShade, khaki, leopardHide, savannaDry } from './finishes'

const WHEEL = 0.052
const ROOF = 0.35

function wheel(s: Sculptor, x: number, y: number, z: number, sides: number): void {
  const across = place(x, y, z, new Euler(0, 0, Math.PI / 2))
  s.add(new CylinderGeometry(WHEEL, WHEEL, 0.036, sides), P.bronze, across)
  s.add(new CylinderGeometry(WHEEL * 0.52, WHEEL * 0.52, 0.04, sides), P.plaster, across)
}

/** An open safari vehicle facing +z, 0.64 long: three rows of seats each higher than the last, six friends and one long lens. */
export function safariVehicle(solid: Sculptor, glass: Sculptor, high: boolean): void {
  const put = (x: Span, y: Span, z: Span, material: Finish = khaki, bevel = 0.006) => box(solid, x, y, z, material, { bevel: high ? bevel : 0 })
  const sides = high ? 16 : 9
  put([-0.115, 0.115], [0.066, 0.085], [-0.3, 0.3], P.bronze, 0)
  put([-0.13, 0.13], [0.082, 0.15], [-0.31, 0.1])
  put([-0.13, -0.118], [0.145, 0.178], [-0.31, 0.02])
  put([0.118, 0.13], [0.145, 0.178], [-0.31, 0.02])
  put([-0.13, 0.13], [0.145, 0.19], [-0.318, -0.306])
  // bonnet, wings, grille and lamps
  put([-0.082, 0.082], [0.085, 0.172], [0.09, 0.292], khaki, 0.012)
  for (const side of [-1, 1]) {
    slab(solid, [[0.1, 0.105], [0.128, 0.15], [0.245, 0.15], [0.29, 0.128], [0.3, 0.1], [0.285, 0.1], [0.265, 0.13], [0.15, 0.13], [0.125, 0.1]], [0.08, 0.132], khaki,
      place(side < 0 ? -0.212 : 0, 0, 0, new Euler(0, -Math.PI / 2, 0)).multiply(place(0, 0, -0.212)))
    solid.add(new CylinderGeometry(0.017, 0.017, 0.012, high ? 10 : 6), P.bulb, place(0.06 * side, 0.138, 0.294, new Euler(Math.PI / 2, 0, 0)))
    for (const z of [-0.2, 0.2]) wheel(solid, 0.115 * side, WHEEL, z, sides)
  }
  put([-0.036, 0.036], [0.1, 0.155], [0.29, 0.297], P.bronze, 0)
  put([-0.12, 0.12], [0.078, 0.096], [0.3, 0.316], P.bronze, 0.003)

  // windscreen, posts and a canvas roof
  const screen = place(0, 0.17, 0.088, new Euler(-0.16, 0, 0))
  box(glass, [-0.108, 0.108], [0, 0.085], [-0.0015, 0.0015], P.plaster, { matrix: screen })
  for (const y of [-0.004, 0.085]) box(solid, [-0.112, 0.112], [y, y + 0.007], [-0.004, 0.004], P.bronze, { matrix: screen })
  for (const x of [-0.12, 0.12]) for (const z of [0.07, -0.12, -0.3]) limb(solid, new Vector3(x, 0.15, z), new Vector3(x, ROOF, z - 0.005), 0.004, 0.004, 5, P.bronze)
  slab(solid, [[-0.138, ROOF - 0.012], [-0.132, ROOF - 0.012], [-0.125, ROOF], [0.125, ROOF], [0.132, ROOF - 0.012], [0.138, ROOF - 0.012], [0.128, ROOF + 0.01], [0, ROOF + 0.018], [-0.128, ROOF + 0.01]], [-0.33, 0.1], canvas)
  wheel(solid, 0, 0.13, -0.33, sides)

  const coats = [P.linen, P.upholstery, canvasShade, P.plaster, savannaDry, P.timberDeck]
  const rows = [0.02, -0.105, -0.23]
  rows.forEach((z, row) => {
    const y = 0.15 + row * 0.024
    put([-0.1, 0.1], [0.12, y], [z - 0.035, z + 0.03], P.upholstery)
    put([-0.1, 0.1], [y, y + 0.05], [z - 0.045, z - 0.032], P.upholstery)
    for (const side of [-1, 1]) {
      const at = new Vector3(0.052 * side, y - 0.002, z - 0.006)
      silhouette(solid, at, 0.185, coats[row * 2 + (side + 1) / 2], true)
      // broad sun hats
      solid.add(new SphereGeometry(0.018, high ? 7 : 5, high ? 4 : 3), side > 0 ? canvas : leopardHide, place(at.x, at.y + 0.096, at.z, 0, new Vector3(1.35, 0.55, 1.35)))
    }
  })
  // the one long lens, resting on a beanbag on the side rail
  put([-0.142, -0.108], [0.176, 0.19], [-0.125, -0.075], canvasShade)
  const [from, along] = [new Vector3(-0.085, 0.205, -0.1), new Vector3(-1, 0.28, 0.5).normalize()]
  const point = (t: number) => from.clone().addScaledVector(along, t)
  limb(solid, point(-0.012), point(0.014), 0.012, 0.012, 7, P.bronze)
  limb(solid, point(0.012), point(0.065), 0.0095, 0.011, high ? 10 : 6, P.plaster)
  limb(solid, point(0.065), point(0.09), 0.0155, 0.0165, high ? 10 : 6, P.bronze)
}
