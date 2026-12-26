import { CylinderGeometry, Euler, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { slab } from '../../kit/shapes/slab'
import { tube } from '../../kit/shapes/tube'
import { aeroplane, brickPale } from './finishes'

const WHEEL = 0.022

/** A high-winged single-engine touring aeroplane on its wheels, nose towards +z: 0.5 long, 0.66 across the wings. */
export function bushPlane(s: Sculptor, high: boolean): void {
  const sides = high ? 12 : 7
  tube(s, [
    [0, 0.098, -0.27, 0.005, 0.01], [0, 0.09, -0.2, 0.016, 0.02], [0, 0.08, -0.08, 0.034, 0.038], [0, 0.082, 0.02, 0.041, 0.047], [0, 0.074, 0.12, 0.038, 0.036], [0, 0.07, 0.19, 0.031, 0.031],
    [0, 0.07, 0.212, 0.02, 0.02],
  ], high ? 20 : 10, sides, aeroplane)
  // cabin glass wrapped under the wing, and a stripe down each side
  tube(s, [[0, 0.112, -0.05, 0.028, 0.018], [0, 0.116, 0.01, 0.036, 0.024], [0, 0.112, 0.06, 0.034, 0.02], [0, 0.098, 0.092, 0.026, 0.01]], high ? 8 : 5, sides, P.bronze)
  for (const side of [-1, 1]) {
    box(s, [side * 0.0385 - 0.004, side * 0.0385 + 0.004], [0.074, 0.082], [-0.05, 0.1], brickPale)
    box(s, [side * 0.036 - 0.003, side * 0.036 + 0.003], [0.105, 0.125], [-0.03, 0.045], P.warmWall)
    slab(s, [[0, -0.045], [0.2 * side, -0.045], [0.325 * side, -0.032], [0.33 * side, 0.02], [0.2 * side, 0.045], [0, 0.045]], [-0.005, 0.006], aeroplane,
      place(0, 0.14, 0.015, new Euler(Math.PI / 2, 0, 0.03 * side)))
    slab(s, [[0.004 * side, -0.27], [0.11 * side, -0.262], [0.11 * side, -0.236], [0.004 * side, -0.215]], [-0.003, 0.003], aeroplane, place(0, 0.102, 0, new Euler(Math.PI / 2, 0, 0)))
    limb(s, new Vector3(0.038 * side, 0.058, 0.02), new Vector3(0.18 * side, 0.141, 0.015), 0.0035, 0.0035, 5, P.plaster)
    limb(s, new Vector3(0.028 * side, 0.052, 0.0), new Vector3(0.078 * side, WHEEL, 0.0), 0.005, 0.004, 5, P.plaster)
    s.add(new CylinderGeometry(WHEEL, WHEEL, 0.014, high ? 12 : 7), P.bronze, place(0.082 * side, WHEEL, 0, new Euler(0, 0, Math.PI / 2)))
    box(s, [0.324 * side - 0.004, 0.324 * side + 0.004], [0.147, 0.155], [0.0, 0.012], P.bulb)
  }
  slab(s, [[-0.2, 0.1], [-0.268, 0.1], [-0.285, 0.185], [-0.25, 0.185]], [-0.003, 0.003], brickPale, place(0, 0, 0, -Math.PI / 2))
  limb(s, new Vector3(0, 0.05, 0.16), new Vector3(0, WHEEL, 0.17), 0.005, 0.004, 5, P.plaster)
  s.add(new CylinderGeometry(WHEEL * 0.85, WHEEL * 0.85, 0.012, high ? 12 : 7), P.bronze, place(0, WHEEL * 0.85, 0.17, new Euler(0, 0, Math.PI / 2)))
  tube(s, [[0, 0.07, 0.208, 0.012], [0, 0.07, 0.224, 0.008], [0, 0.07, 0.232, 0.002]], 3, sides, brickPale)
  box(s, [-0.062, 0.062], [-0.005, 0.005], [-0.0015, 0.0015], P.bronze, { matrix: place(0, 0.07, 0.222, new Euler(0, 0, 0.5)) })
}
