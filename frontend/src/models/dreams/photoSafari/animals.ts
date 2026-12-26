import { Euler, SphereGeometry, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { slab } from '../../kit/shapes/slab'
import { tube } from '../../kit/shapes/tube'
import type { Station } from '../../kit/shapes/tube'
import { elephantHide, giraffeHide, giraffePatch, ivory, leopardHide, leopardPale, leopardSpot } from './finishes'
import { markings } from './markings'

const eye = (s: Sculptor, x: number, y: number, z: number, r: number) => s.add(new SphereGeometry(r, 5, 4), P.bronze, place(x, y, z))

/** A bull savanna elephant, 0.43 at the shoulder, facing +z with its trunk reaching down to drink. */
export function elephant(s: Sculptor, high: boolean): void {
  const [sides, few] = high ? [16, 9] : [9, 6]
  const rings = (n: number) => (high ? n : Math.ceil(n * 0.55))
  tube(s, [
    [0, 0.29, -0.27, 0.04, 0.05], [0, 0.305, -0.22, 0.095, 0.105], [0, 0.31, -0.11, 0.122, 0.127], [0, 0.295, 0.01, 0.128, 0.132], [0, 0.32, 0.11, 0.105, 0.12], [0, 0.35, 0.18, 0.062, 0.08],
  ], rings(16), sides, elephantHide)
  tube(s, [[0, 0.37, 0.13, 0.05, 0.06], [0, 0.4, 0.19, 0.072, 0.082], [0, 0.375, 0.255, 0.06, 0.07], [0, 0.335, 0.3, 0.036, 0.038]], rings(10), sides, elephantHide)
  tube(s, [[0, 0.355, 0.275, 0.042, 0.044], [0, 0.27, 0.325, 0.03], [0, 0.16, 0.34, 0.022], [0, 0.06, 0.345, 0.017], [0, 0.018, 0.375, 0.014], [0, 0.03, 0.4, 0.012]], rings(16), few, elephantHide)
  const legs: [number, number, number][] = [[-0.068, 0.12, 0.03], [0.068, 0.12, -0.035], [-0.068, -0.17, -0.02], [0.068, -0.17, 0.035]]
  for (const [x, z, step] of legs) {
    tube(s, [[x, 0.29, z, 0.052, 0.062], [x, 0.16, z + step * 0.3, 0.04, 0.043], [x, 0.05, z + step, 0.036, 0.038], [x, 0.002, z + step * 1.1, 0.041, 0.043]], rings(7), few, elephantHide)
  }
  // the great ears, spread a little as if listening
  const ear = [[0, 0.075], [0.05, 0.095], [0.115, 0.085], [0.145, 0.035], [0.13, -0.035], [0.085, -0.095], [0.045, -0.125], [0.02, -0.075], [0, -0.04]] as const
  for (const side of [-1, 1]) {
    slab(s, ear.map(([x, y]) => [x * side, y] as const), [-0.005, 0.005], elephantHide, place(0.055 * side, 0.395, 0.185, new Euler(0.1, 0.62 * side, 0)))
    tube(s, [[0.036 * side, 0.325, 0.27, 0.0105], [0.052 * side, 0.27, 0.325, 0.009], [0.052 * side, 0.25, 0.385, 0.007], [0.044 * side, 0.262, 0.43, 0.002]], rings(7), 6, ivory)
    eye(s, 0.058 * side, 0.395, 0.25, 0.006)
  }
  limb(s, new Vector3(0, 0.33, -0.275), new Vector3(0.012, 0.15, -0.3), 0.008, 0.004, 5, elephantHide)
  leaf(s, new Vector3(0.012, 0.155, -0.3), new Vector3(0.014, 0.105, -0.302), 0.016, P.bronze)
}

/** A Masai giraffe, 0.75 to the horns, facing +z. */
export function giraffe(s: Sculptor, high: boolean, random: Random): void {
  const [sides, few] = high ? [12, 7] : [8, 5]
  const rings = (n: number) => (high ? n : Math.ceil(n * 0.6))
  const body = tube(s, [[0, 0.37, -0.145, 0.018, 0.025], [0, 0.39, -0.115, 0.044, 0.05], [0, 0.405, -0.02, 0.054, 0.062], [0, 0.425, 0.07, 0.05, 0.064], [0, 0.445, 0.12, 0.028, 0.042]], rings(12), sides, giraffeHide)
  const neck = tube(s, [[0, 0.42, 0.075, 0.036, 0.05], [0, 0.5, 0.125, 0.028, 0.036], [0, 0.6, 0.18, 0.02, 0.025], [0, 0.71, 0.235, 0.017, 0.019]], rings(12), sides, giraffeHide)
  tube(s, [[0, 0.722, 0.215, 0.014], [0, 0.73, 0.245, 0.021, 0.022], [0, 0.712, 0.285, 0.014, 0.015], [0, 0.692, 0.325, 0.011, 0.011]], rings(8), few, giraffeHide)
  markings(s, body, { rows: high ? 8 : 5, columns: high ? 9 : 7, cover: 0.8, corners: high ? 6 : 5 }, giraffePatch, random)
  markings(s, neck, { rows: high ? 11 : 6, columns: high ? 6 : 5, cover: 0.76, corners: high ? 6 : 5 }, giraffePatch, random)
  const legs: [number, number, number][] = [[-0.03, 0.08, 0.022], [0.03, 0.08, -0.012], [-0.032, -0.105, -0.022], [0.032, -0.105, 0.018]]
  for (const [x, z, step] of legs) {
    const leg = tube(s, [[x, 0.4, z, 0.022, 0.034], [x, 0.29, z, 0.016, 0.021], [x, 0.18, z + step * 0.4, 0.0115, 0.013], [x, 0.03, z + step, 0.008, 0.009], [x, 0.002, z + step, 0.012]], rings(10), few, giraffeHide)
    if (high) markings(s, leg, { rows: 9, columns: 3, cover: 0.66, corners: 5 }, giraffePatch, random)
  }
  slab(s, [[0.074, 0.5], [0.141, 0.605], [0.2, 0.716], [0.225, 0.716], [0.175, 0.6], [0.12, 0.5]], [-0.004, 0.004], giraffePatch, place(0, 0, 0, -Math.PI / 2))
  for (const side of [-1, 1]) {
    limb(s, new Vector3(0.009 * side, 0.745, 0.238), new Vector3(0.012 * side, 0.778, 0.23), 0.004, 0.0045, 5, giraffePatch)
    leaf(s, new Vector3(0.014 * side, 0.738, 0.226), new Vector3(0.052 * side, 0.748, 0.212), 0.018, giraffeHide)
    eye(s, 0.0185 * side, 0.732, 0.255, 0.004)
  }
  limb(s, new Vector3(0, 0.4, -0.15), new Vector3(0, 0.26, -0.165), 0.005, 0.003, 4, giraffeHide)
  leaf(s, new Vector3(0, 0.27, -0.165), new Vector3(0, 0.19, -0.168), 0.018, P.bronze)
}

/** A leopard at ease along a bough (the bough's top is y = 0), head up and facing +z, legs and tail hanging either side. */
export function leopard(s: Sculptor, high: boolean, random: Random): void {
  const [sides, few] = high ? [12, 7] : [8, 5]
  const body = tube(s, [[0, 0.02, -0.125, 0.017, 0.018], [0, 0.026, -0.09, 0.032, 0.031], [0, 0.024, -0.02, 0.029, 0.027], [0, 0.03, 0.05, 0.031, 0.031], [0, 0.048, 0.085, 0.022, 0.025]], high ? 14 : 8, sides, leopardHide)
  markings(s, body, { rows: high ? 12 : 6, columns: high ? 11 : 7, cover: 0.52, corners: 5 }, leopardSpot, random)
  const head = tube(s, [[0, 0.05, 0.078, 0.021, 0.023], [0, 0.07, 0.108, 0.025, 0.023], [0, 0.064, 0.132, 0.015, 0.014], [0, 0.06, 0.142, 0.01, 0.009]], 7, high ? 10 : 7, leopardHide)
  if (high) markings(s, head, { rows: 7, columns: 10, cover: 0.42, corners: 4 }, leopardSpot, random)
  const ball = new SphereGeometry(1, high ? 8 : 5, high ? 6 : 3)
  const soft = (x: number, y: number, z: number, size: Vector3, finish: Finish) => s.add(ball, finish, place(x, y, z, 0, size))
  soft(0, 0.056, 0.1385, new Vector3(0.0125, 0.0085, 0.0115), leopardPale)
  soft(0, 0.0625, 0.149, new Vector3(0.0042, 0.003, 0.0028), leopardSpot)
  for (const side of [-1, 1]) {
    // round ears set low and wide, dark behind and pale in front
    soft(0.0205 * side, 0.0865, 0.1, new Vector3(0.0082, 0.0078, 0.0032), leopardSpot)
    soft(0.0205 * side, 0.0862, 0.1025, new Vector3(0.0048, 0.0045, 0.0022), leopardPale)
    eye(s, 0.0115 * side, 0.0725, 0.1275, 0.0034)
    const front: Station[] = [[0.022 * side, 0.024, 0.055, 0.015], [0.038 * side, -0.02, 0.07, 0.011], [0.036 * side, -0.068, 0.076, 0.009], [0.036 * side, -0.082, 0.088, 0.01]]
    const hind: Station[] = [[0.024 * side, 0.022, -0.09, 0.02], [0.042 * side, -0.014, -0.07, 0.014], [0.036 * side, -0.058, -0.088, 0.008], [0.036 * side, -0.074, -0.076, 0.009]]
    for (const leg of [front, hind]) {
      const skin = tube(s, leg, 6, few, leopardHide)
      if (high) markings(s, skin, { rows: 5, columns: 4, cover: 0.45, corners: 4 }, leopardSpot, random)
    }
  }
  const tail = tube(s, [[0, 0.018, -0.125, 0.009], [0.022, -0.01, -0.155, 0.007], [0.03, -0.09, -0.16, 0.0065], [0.024, -0.155, -0.15, 0.006], [0.026, -0.18, -0.13, 0.005]], high ? 12 : 7, 6, leopardHide)
  markings(s, tail, { rows: high ? 8 : 5, columns: 3, cover: 0.55, corners: 4 }, leopardSpot, random)
}
