import { CylinderGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { loft } from '../../kit/shapes/loft'
import * as F from './finishes'
import { PAD } from './slopes'

const SCALE = 0.064

/** A light single-engined mountain helicopter in metres, nose towards +z: 10.9 m long under a 10.7 m three-bladed rotor. */
function helicopter(s: Sculptor, high: boolean): void {
  const sides = high ? 14 : 8
  loft(s, [[0, 1.12, 2.72, 0.12, 0.1], [0, 1.18, 2.5, 0.46, 0.34], [0, 1.36, 1.9, 0.78, 0.66], [0, 1.52, 1.1, 0.92, 0.88], [0, 1.56, 0, 0.93, 0.92],
    [0, 1.62, -0.9, 0.84, 0.84], [0, 1.82, -1.9, 0.48, 0.52], [0, 1.98, -2.7, 0.24, 0.27]], sides, F.airframe, { squareness: 2.6 })
  // the bubble: curved glazing from the nose up over the pilots
  loft(s, [[0, 1.34, 2.5, 0.3, 0.16], [0, 1.6, 2.02, 0.68, 0.46], [0, 1.78, 1.4, 0.86, 0.62], [0, 1.84, 0.86, 0.9, 0.6]], sides, F.canopy, { squareness: 2.5 })
  box(s, [-0.02, 0.02], [1.5, 2.36], [0.9, 2.1], F.airframe, { matrix: at(0, 0.02, 0) })
  loft(s, [[0, 1.98, -2.6, 0.24, 0.27], [0, 2.12, -6.3, 0.11, 0.13], [0, 2.16, -7.2, 0.07, 0.09]], high ? 10 : 6, F.airframe)
  loft(s, [[0, 2.42, 0.95, 0.2, 0.1], [0, 2.56, 0.5, 0.42, 0.24], [0, 2.58, -0.7, 0.42, 0.28], [0, 2.44, -1.75, 0.22, 0.2]], sides, F.airframeBand, { squareness: 3 })
  limb(s, new Vector3(0, 2.6, -1.5), new Vector3(0, 2.72, -2.05), 0.16, 0.18, high ? 8 : 5, P.bronze)
  for (const side of [-1, 1]) {
    const x = side * 0.915
    for (const [z0, z1] of [[-0.55, 0.08], [0.2, 0.82]]) box(s, [x - 0.03, x + 0.03], [1.62, 2.12], [z0, z1], F.canopy, { bevel: 0.02 })
    box(s, [x - 0.025, x + 0.025], [1.2, 1.36], [-0.8, 1.3], F.airframeBand)
    // skids on two bowed cross tubes
    limb(s, new Vector3(side * 1.1, 0.06, -1.5), new Vector3(side * 1.1, 0.06, 1.75), 0.055, 0.055, 5, P.bronze)
    limb(s, new Vector3(side * 1.1, 0.06, 1.75), new Vector3(side * 1.1, 0.26, 2.05), 0.055, 0.04, 5, P.bronze)
    for (const z of [-0.85, 1.05]) limb(s, new Vector3(side * 0.45, 0.78, z), new Vector3(side * 1.1, 0.06, z), 0.05, 0.05, 5, P.bronze)
  }
  // tail: stabiliser, swept fins and a two-bladed rotor on the right
  box(s, [-1.25, 1.25], [2.1, 2.16], [-5.5, -5.05], F.airframe)
  placed(s, at(0, 2.15, -6.75, 1, { pitch: -0.45 }), (fin) => {
    box(fin, [-0.05, 0.05], [0, 1.45], [-0.32, 0.3], F.airframeBand)
    box(fin, [-0.055, 0.055], [1.12, 1.46], [-0.33, 0.31], F.airframe)
  })
  placed(s, at(0, 2.1, -6.75, 1, { pitch: 0.35 }), (fin) => box(fin, [-0.05, 0.05], [-0.85, 0], [-0.24, 0.22], F.airframeBand))
  placed(s, at(-0.2, 2.2, -6.55, 1, { pitch: 0.6 }), (rotor) => {
    box(rotor, [-0.02, 0.02], [-0.93, 0.93], [-0.09, 0.09], P.bronze)
    box(rotor, [-0.08, 0.2], [-0.06, 0.06], [-0.06, 0.06], P.bronze)
  })
  limb(s, new Vector3(0, 2.75, 0.1), new Vector3(0, 3.24, 0.1), 0.09, 0.07, 6, P.bronze)
  s.add(new CylinderGeometry(0.26, 0.26, 0.1, high ? 10 : 6), P.bronze, at(0, 3.24, 0.1))
  for (let i = 0; i < 3; i++) {
    placed(s, at(0, 3.27, 0.1, 1, { yaw: 0.35 + (i * Math.PI * 2) / 3 }), (blade) => {
      // each blade sags under its own weight while the rotor is still
      let [z, y] = [0.2, 0]
      for (const [length, drop] of [[1.7, 0.02], [1.75, 0.09], [1.75, 0.18]]) {
        box(blade, [-0.15, 0.15], [-0.02, 0.02], [0, length + 0.02], F.slate, { matrix: at(0, y, z, 1, { pitch: drop }) })
        y -= Math.sin(drop) * length
        z += Math.cos(drop) * length
      }
    })
  }
}

/** The pad: a swept round deck with its letter and a ring of lights. */
export function helipad(s: Sculptor, high: boolean): void {
  const { x, z, top } = PAD
  const sides = high ? 40 : 20
  s.add(new CylinderGeometry(0.34, 0.36, 0.05, sides), F.padDeck, at(x, top + 0.005, z))
  s.add(new CylinderGeometry(0.315, 0.315, 0.004, sides), F.snow, at(x, top + 0.0305, z))
  s.add(new CylinderGeometry(0.29, 0.29, 0.004, sides), F.padDeck, at(x, top + 0.032, z))
  const y: [number, number] = [top + 0.03, top + 0.036]
  placed(s, at(x, 0, z, 1, { yaw: -0.5 }), (pad) => {
    for (const side of [-1, 1]) box(pad, [side * 0.13 - 0.02, side * 0.13 + 0.02], y, [-0.17, 0.17], F.snow)
    box(pad, [-0.12, 0.12], y, [-0.018, 0.018], F.snow)
    for (let i = 0; i < 10; i++) {
      const turn = (i / 10) * Math.PI * 2
      const [lx, lz] = [Math.cos(turn) * 0.328, Math.sin(turn) * 0.328]
      box(pad, [lx - 0.008, lx + 0.008], [top + 0.028, top + 0.046], [lz - 0.008, lz + 0.008], P.bulb)
    }
  })
  placed(s, at(x - 0.02, top + 0.035, z - 0.0, SCALE, { yaw: -1.0 }), (part) => helicopter(part, high))
}
