import { Vector3 } from 'three'
import { leaf, limb } from '../../sculpt/organic'
import type { Sculptor } from '../../sculpt/Sculptor'
import { tube } from '../../kit/shapes/tube'
import { antler, elkHide, elkMane } from './finishes'

/** A Roosevelt elk bull, 0.21 at the shoulder, facing +z. */
export function elk(s: Sculptor, high: boolean): void {
  const [sides, few] = high ? [10, 6] : [7, 4]
  const rings = (n: number) => (high ? n : Math.ceil(n / 2))
  tube(s, [[0, 0.175, -0.13, 0.014, 0.018], [0, 0.172, -0.1, 0.037, 0.04], [0, 0.168, -0.01, 0.04, 0.043], [0, 0.178, 0.065, 0.034, 0.043], [0, 0.19, 0.1, 0.018, 0.028]], rings(12), sides, elkHide)
  tube(s, [[0, 0.175, 0.07, 0.027, 0.038], [0, 0.22, 0.115, 0.021, 0.027], [0, 0.265, 0.14, 0.014, 0.016]], rings(7), sides, elkMane)
  tube(s, [[0, 0.272, 0.13, 0.013, 0.014], [0, 0.268, 0.16, 0.013, 0.013], [0, 0.255, 0.2, 0.007, 0.008]], rings(6), few, elkMane)
  for (const x of [-0.021, 0.021]) {
    for (const z of [-0.09, 0.062]) {
      const step = x * z > 0 ? 0.014 : -0.01
      tube(s, [[x, 0.165, z, 0.015, 0.024], [x, 0.09, z - (z < 0 ? 0.01 : 0), 0.008, 0.01], [x, 0.0, z + step, 0.0065]], rings(6), few, elkMane)
    }
    const side = Math.sign(x)
    leaf(s, new Vector3(0.01 * side, 0.275, 0.13), new Vector3(0.042 * side, 0.285, 0.118), 0.014, elkHide)
    // main beam sweeping back, tines forward
    const beam = tube(s, [[0.007 * side, 0.28, 0.138, 0.004], [0.045 * side, 0.32, 0.105, 0.0038], [0.066 * side, 0.375, 0.075, 0.003], [0.05 * side, 0.43, 0.07, 0.0012]], rings(9), 5, antler)
    for (const t of [0.12, 0.36, 0.58, 0.78]) {
      const from = beam.at(t, 0.25, -0.002)
      limb(s, from, from.clone().add(new Vector3(0.006 * side, 0.026 + 0.01 * t, 0.034 - 0.012 * t)), 0.0028, 0.0008, 4, antler)
    }
  }
  leaf(s, new Vector3(0, 0.182, -0.135), new Vector3(0, 0.14, -0.148), 0.018, antler)
}
