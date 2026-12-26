import type { Matrix4 } from 'three'
import { CylinderGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { cutout } from '../../kit/shapes/cutout'
import { loft } from '../../kit/shapes/loft'
import * as F from './finishes'

/** A plan outline with round tips, for wings and tail. */
function aerofoil(half: number, leading: number, trailing: number, steps: number): PlanPoint[] {
  const [middle, chord] = [(leading + trailing) / 2, (leading - trailing) / 2]
  const tip = (side: number) => Array.from({ length: steps + 1 }, (_, i): PlanPoint => {
    const turn = -Math.PI / 2 + (Math.PI * i) / steps
    return [side * (half - chord * 0.45 + Math.cos(turn) * chord * 0.45), middle + side * Math.sin(turn) * chord]
  })
  return [...tip(1), ...tip(-1)]
}

function floats(s: Sculptor, sides: number): void {
  for (const side of [-1, 1]) {
    const x = side * 1.3
    loft(s, [[x, 0.42, 3.35, 0.06, 0.06], [x, 0.3, 2.9, 0.26, 0.24], [x, 0.16, 2.0, 0.4, 0.4], [x, 0.12, 0.3, 0.43, 0.44], [x, 0.14, -0.4, 0.42, 0.42],
      [x, 0.24, -2.4, 0.3, 0.26], [x, 0.34, -4.1, 0.1, 0.1]], sides, F.float, { squareness: 3 })
    box(s, [x - 0.03, x + 0.03], [-0.15, 0.35], [-4.35, -4.05], P.bronze)
    for (const z of [1.5, -1.1]) {
      limb(s, new Vector3(x, 0.5, z), new Vector3(side * 0.5, 1.3, z + (z > 0 ? -0.1 : 0.5)), 0.05, 0.05, 5, F.float)
      limb(s, new Vector3(x, 0.45, z), new Vector3(0, 0.45, z), 0.045, 0.045, 5, F.float)
    }
    limb(s, new Vector3(x, 0.5, -0.9), new Vector3(side * 0.5, 1.3, 1.2), 0.035, 0.035, 4, F.float)
  }
}

/** A classic high-winged bush plane on floats, in metres: 14.6 m across, radial engine, slab sides, a tall rounded fin. */
export function floatPlane(s: Sculptor, matrix: Matrix4, high: boolean): void {
  placed(s, matrix, (a) => {
    const sides = high ? 14 : 8
    loft(a, [[0, 1.98, 3.02, 0.5, 0.5], [0, 1.98, 2.9, 0.64, 0.64], [0, 1.97, 2.2, 0.7, 0.72], [0, 1.94, 2.0, 0.66, 0.7]], sides, F.airframe)
    a.add(new CylinderGeometry(0.44, 0.44, 0.03, sides), P.bronze, at(0, 1.98, 3.03, 1, { pitch: Math.PI / 2 }))
    loft(a, [[0, 1.9, 2.1, 0.6, 0.66], [0, 1.88, 1.4, 0.64, 0.72], [0, 1.9, 0.4, 0.66, 0.74], [0, 1.92, -0.9, 0.62, 0.7], [0, 2.0, -2.6, 0.38, 0.5], [0, 2.12, -5.0, 0.1, 0.24], [0, 2.14, -5.7, 0.04, 0.12]],
      sides, F.airframe, { squareness: 4 })
    // cabin above the sills: windscreen, doors, side lights
    loft(a, [[0, 2.5, 1.62, 0.52, 0.06], [0, 2.62, 1.05, 0.58, 0.26], [0, 2.64, -0.4, 0.58, 0.26], [0, 2.52, -1.3, 0.42, 0.14]], sides, F.airframe, { squareness: 4 })
    box(a, [-0.5, 0.5], [0, 0.6], [-0.01, 0.015], F.planeGlass, { matrix: at(0, 2.4, 1.6, 1, { pitch: -0.95 }) })
    for (const side of [-1, 1]) {
      const x = side * 0.625
      for (const [z0, z1] of [[0.62, 1.2], [-0.12, 0.46], [-0.78, -0.28]]) box(a, [x - 0.04, x + 0.04], [2.08, 2.5], [z0, z1], F.planeGlass, { bevel: 0.03 })
      // the cheat line, and struts out to the wing
      box(a, [side * 0.655 - 0.02, side * 0.655 + 0.02], [1.78, 1.94], [-1.0, 2.0], F.trim)
      limb(a, new Vector3(side * 0.6, 1.4, 0.45), new Vector3(side * 3.3, 2.82, 0.4), 0.055, 0.05, 5, F.airframe)
      limb(a, new Vector3(side * 0.7, 1.48, 2.3), new Vector3(side * 0.72, 1.35, 1.6), 0.09, 0.07, 5, P.bronze)
    }
    prism(a, aerofoil(7.3, 1.25, -0.4, high ? 8 : 4), 2.83, 3.02, F.airframe)
    for (const side of [-1, 1]) box(a, [side * 6.2 - 0.5, side * 6.2 + 0.5], [2.825, 3.026], [-0.36, 1.2], F.trim)
    prism(a, aerofoil(2.4, -4.55, -5.55, high ? 6 : 3), 2.3, 2.38, F.airframe)
    // the fin, broad and rounded, with a long fillet along the spine
    cutout(a, [[3.4, 2.4], [4.5, 2.7], [4.85, 3.5], [5.15, 3.85], [5.6, 3.85], [5.95, 3.4], [6.05, 2.6], [5.75, 2.05], [4.8, 2.1]], [], 0.09, F.trim, at(0, 0, 0, 1, { yaw: Math.PI / 2 }))
    a.add(new CylinderGeometry(0.06, 0.16, 0.34, 8), F.trim, at(0, 1.98, 3.2, 1, { pitch: Math.PI / 2 }))
    for (let i = 0; i < 3; i++) box(a, [-0.09, 0.09], [0.1, 1.28], [3.14, 3.17], P.bronze, { matrix: at(0, 1.98, 0, 1, { roll: 0.4 + (i * Math.PI * 2) / 3 }) })
    for (const [x, light] of [[-7.2, F.canoe], [7.2, P.bulb]] as const) box(a, [x - 0.08, x + 0.08], [2.88, 2.98], [0.4, 0.6], light)
    floats(a, high ? 10 : 6)
  })
}
