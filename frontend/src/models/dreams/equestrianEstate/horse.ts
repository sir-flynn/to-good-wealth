import type { Matrix4 } from 'three'
import { Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import type { Sculptor } from '../../sculpt/Sculptor'
import { placed } from '../../kit/placing/placed'
import { loft } from '../../kit/shapes/loft'
import type { Ring } from '../../kit/shapes/loft'

type Point = readonly [y: number, z: number]
/** Knee or hock, fetlock and toe of one leg. */
type Leg = readonly [Point, Point, Point]

export interface HorsePose {
  /** Where the neck bends and where it meets the head. */
  crest: Point
  poll: Point
  muzzle: Point
  fore: readonly [Leg, Leg]
  hind: readonly [Leg, Leg]
  tail: readonly [Point, Point]
}

export interface Coat {
  body: Finish
  points: Finish
  mane: Finish
}

const hoof = finish('#3a2f3d', 0.6)
export const bay: Coat = { body: finish('#855a48', 0.55), points: finish('#46323a', 0.6), mane: finish('#33262f', 0.8) }
export const chestnut: Coat = { body: finish('#a56b4c', 0.55), points: finish('#99644a', 0.6), mane: finish('#b5805a', 0.8) }
export const grey: Coat = { body: finish('#c9bfc9', 0.6), points: finish('#94879a', 0.65), mane: finish('#e4dae2', 0.8) }

const standFore: Leg = [[0.52, 0.5], [0.15, 0.49], [0, 0.56]]
const standHind: Leg = [[0.56, -0.72], [0.16, -0.68], [0, -0.6]]

export const standing: HorsePose = {
  crest: [1.74, 0.84], poll: [2.06, 1.1], muzzle: [1.62, 1.5],
  fore: [standFore, [[0.52, 0.56], [0.15, 0.57], [0, 0.64]]], hind: [standHind, [[0.55, -0.8], [0.16, -0.8], [0, -0.72]]],
  tail: [[1.3, -0.98], [0.62, -0.95]],
}

export const grazing: HorsePose = {
  crest: [1.12, 1.04], poll: [0.72, 1.3], muzzle: [0.1, 1.4],
  fore: [standFore, [[0.53, 0.64], [0.16, 0.74], [0, 0.82]]], hind: standing.hind, tail: standing.tail,
}

export const walking: HorsePose = {
  crest: [1.7, 0.88], poll: [1.96, 1.18], muzzle: [1.5, 1.56],
  fore: [[[0.56, 0.7], [0.2, 0.82], [0.04, 0.94]], [[0.5, 0.42], [0.17, 0.22], [0, 0.26]]],
  hind: [[[0.54, -0.6], [0.16, -0.44], [0, -0.36]], [[0.6, -0.92], [0.22, -1.06], [0.04, -1.02]]],
  tail: [[1.32, -1.0], [0.68, -1.04]],
}

/** Knees up and tight in front, hind legs trailing: the moment over the top of a fence. */
export const jumping: HorsePose = {
  crest: [1.62, 0.96], poll: [1.76, 1.34], muzzle: [1.34, 1.72],
  fore: [[[0.98, 0.96], [0.72, 0.72], [0.62, 0.62]], [[0.92, 0.98], [0.62, 0.78], [0.52, 0.68]]],
  hind: [[[0.76, -1.06], [0.62, -1.46], [0.66, -1.64]], [[0.7, -1.02], [0.52, -1.4], [0.56, -1.58]]],
  tail: [[1.5, -1.16], [1.34, -1.56]],
}

const BARREL: Ring[] = [
  [0, 1.3, -0.84, 0.1, 0.12], [0, 1.3, -0.74, 0.22, 0.25], [0, 1.31, -0.52, 0.27, 0.31], [0, 1.29, -0.22, 0.27, 0.29],
  [0, 1.24, 0.12, 0.29, 0.33], [0, 1.26, 0.42, 0.26, 0.37], [0, 1.3, 0.64, 0.22, 0.31], [0, 1.31, 0.8, 0.13, 0.18],
]

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const ring = ([y, z]: Point, x: number, w: number, h: number): Ring => [x, y, z, w, h]

function legs(s: Sculptor, pose: HorsePose, coat: Coat, sides: number): void {
  for (const [i, x] of [-0.15, 0.15].entries()) {
    const [knee, fetlock, toe] = pose.fore[i]
    loft(s, [ring([1.22, 0.56], x, 0.09, 0.17), ring([0.94, 0.52], x, 0.09, 0.12), ring(mix([0.94, 0.52], knee, 0.65), x, 0.06, 0.065), ring(knee, x, 0.055, 0.06)], sides, coat.body)
    const [hock, ankle, tip] = pose.hind[i]
    const stifle: Point = [0.98, -0.5]
    loft(s, [ring([1.34, -0.6], x, 0.12, 0.24), ring(stifle, x, 0.115, 0.19), ring(mix(stifle, hock, 0.6), x, 0.07, 0.09), ring(hock, x, 0.055, 0.07)], sides, coat.body)
    for (const [joint, low, end] of [[knee, fetlock, toe], [hock, ankle, tip]]) {
      loft(s, [ring(joint, x, 0.054, 0.062), ring(mix(joint, low, 0.4), x, 0.036, 0.042), ring(low, x, 0.045, 0.05), ring(mix(low, end, sides > 3 ? 0.6 : 1), x, 0.04, 0.045)], sides, coat.points)
      if (sides > 3) loft(s, [ring(mix(low, end, 0.55), x, 0.045, 0.05), ring(end, x, 0.062, 0.07)], sides, hoof)
    }
  }
}

function headAndNeck(s: Sculptor, { crest, poll, muzzle }: HorsePose, coat: Coat, sides: number): void {
  loft(s, [ring([1.36, 0.56], 0, 0.16, 0.34), ring(mix([1.36, 0.56], crest, 0.55), 0, 0.12, 0.27), ring(crest, 0, 0.09, 0.2), ring(poll, 0, 0.07, 0.125)], sides, coat.body)
  const along = new Vector3(0, muzzle[0] - poll[0], muzzle[1] - poll[1]).normalize()
  const start: Point = [poll[0] - along.y * 0.08, poll[1] - along.z * 0.08]
  loft(s, [ring(start, 0, 0.05, 0.06), ring(mix(start, muzzle, 0.2), 0, 0.095, 0.13), ring(mix(start, muzzle, 0.42), 0, 0.09, 0.14),
    ring(mix(start, muzzle, 0.72), 0, 0.06, 0.082), ring(mix(start, muzzle, 0.92), 0, 0.062, 0.076), ring(muzzle, 0, 0.042, 0.05)], sides, coat.body)
  for (const x of [-0.05, 0.05]) {
    const root = new Vector3(x, poll[0] + 0.04, poll[1] + 0.02)
    limb(s, root, root.clone().addScaledVector(along, -0.17).add(new Vector3(x * 0.5, 0.05, 0)), 0.035, 0.004, 4, coat.body)
  }
  // the mane falls along the crest, with a forelock between the ears
  const locks = sides > 6 ? 9 : 4
  for (let i = 0; i <= locks; i++) {
    const t = i / locks
    const [y, z] = t < 0.5 ? mix([1.62, 0.36], [crest[0] + 0.15, crest[1] - 0.13], t * 2) : mix([crest[0] + 0.15, crest[1] - 0.13], [poll[0] + 0.07, poll[1] - 0.09], t * 2 - 1)
    leaf(s, new Vector3(0, y + 0.03, z), new Vector3(0.15, y - 0.16, z + 0.05), 0.16, coat.mane)
    leaf(s, new Vector3(0, y - 0.03, z - 0.04), new Vector3(0, y + 0.05, z + 0.08), 0.06, coat.mane)
  }
}

/** Only what shows over a stable door: the origin is where the feet would be. */
export function horseLookingOut(s: Sculptor, matrix: Matrix4, coat: Coat, high: boolean): void {
  placed(s, matrix, (h) => headAndNeck(h, standing, coat, high ? 8 : 6))
}

/** A horse in metres, 1.65 m at the withers, standing at the origin and facing +z. */
export function horse(s: Sculptor, matrix: Matrix4, pose: HorsePose, coat: Coat, high: boolean): void {
  placed(s, matrix, (h) => {
    const sides = high ? 10 : 5
    loft(h, BARREL, sides, coat.body)
    headAndNeck(h, pose, coat, high ? 8 : 5)
    legs(h, pose, coat, high ? 6 : 3)
    const [middle, end] = pose.tail
    loft(h, [ring([1.46, -0.78], 0, 0.04, 0.05), ring([1.44, -0.9], 0, 0.06, 0.06), ring(middle, 0, 0.09, 0.085), ring(mix(middle, end, 0.6), 0, 0.085, 0.08), ring(end, 0, 0.02, 0.02)], high ? 6 : 4, coat.mane)
  })
}
