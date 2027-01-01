import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { limb, lump, skin } from './draw'

/** A spot of somebody's own axes, in which they face z, as a point of the place. */
type Place = (x: number, y: number, z: number) => Point
type Joint = readonly [x: number, y: number, z: number]
/** A round of cloth: how high, how wide and how deep from its middle, and how far forward that is. */
type Round = readonly [y: number, wide: number, deep: number, forward?: number]

const SHOE = '#1f1a18'

interface Dressed {
  coat: readonly Round[]
  arms: readonly [shoulder: Joint, elbow: Joint, hand: Joint][]
  /** Where each foot is on its way, and how far its heel has left the ground. */
  feet: readonly (readonly [x: number, z: number, lifted: number])[]
  /** Hips, knees and ankles: how thick. */
  legs: readonly [number, number, number]
  head: Joint
  long?: boolean
  colours: { coat: string; hem: string; legs: string; skin: string; hair: string; scarf?: string }
}

/** Somebody in plain clothes, seen mostly from behind: a coat in one piece from its collar to its hem, and under it legs in the middle of a step. */
function somebody(k: Work['k'], place: Place, { coat, arms, feet, legs, head: [hx, hy, hz], long, colours }: Dressed) {
  const sides = k.fine ? 16 : 8
  const turn = Math.atan2(place(0, 0, 1)[0] - place(0, 0, 0)[0], place(0, 0, 1)[2] - place(0, 0, 0)[2])
  const cloth = (rounds: readonly Round[], tone: (i: number) => string) => skin(k, 'canvas', rounds.map(([y, wide, deep, forward = 0]) => Array.from({ length: sides }, (_, i) => {
    const a = i / sides * Math.PI * 2
    return place(Math.sin(a) * wide, y, forward + Math.cos(a) * deep)
  })), tone)
  cloth(coat, (i) => (i === 0 ? colours.hem : colours.coat))
  for (const [shoulder, elbow, hand] of arms) {
    limb(k, 'canvas', place(...shoulder), place(...elbow), 0.062, 0.052, colours.coat, 8)
    lump(k, 'canvas', place(...shoulder), [0.064, 0.058, 0.064], colours.coat, turn, 8)
    lump(k, 'canvas', place(...elbow), [0.053, 0.053, 0.053], colours.coat, turn, 8)
    limb(k, 'canvas', place(...elbow), place(...hand), 0.052, 0.04, colours.coat, 8)
    lump(k, 'canvas', place(...hand), [0.036, 0.042, 0.046], colours.skin, turn, 6)
  }
  feet.forEach(([x, z, lifted]) => {
    const [hip, knee, ankle]: Joint[] = [[x * 0.95, 0.86, 0], [x, 0.47 + lifted * 0.2, z * 0.5 + 0.045], [x, 0.09 + lifted, z]]
    limb(k, 'canvas', place(...hip), place(...knee), legs[0], legs[1], colours.legs, 9)
    lump(k, 'canvas', place(...knee), [legs[1], legs[1], legs[1]], colours.legs, turn, 8)
    limb(k, 'canvas', place(...knee), place(...ankle), legs[1], legs[2], colours.legs, 9)
    lump(k, 'canvas', place(x, 0.05 + lifted * 0.7, z + 0.045), [0.045, 0.055, 0.125], SHOE, turn, 8)
  })
  limb(k, 'canvas', place(hx * 0.5, hy - 0.2, hz * 0.5), place(hx, hy - 0.06, hz), 0.052, 0.046, colours.skin, 8)
  lump(k, 'canvas', place(hx, hy, hz), [0.077, 0.112, 0.094], colours.skin, turn, 12)
  lump(k, 'canvas', place(hx, hy + 0.026, hz - 0.02), [0.09, 0.108, 0.1], colours.hair, turn, 12)
  for (const side of [-1, 1]) if (!long) lump(k, 'canvas', place(hx + side * 0.08, hy - 0.01, hz + 0.008), [0.014, 0.028, 0.018], colours.skin, turn, 6)
  if (long) lump(k, 'canvas', place(hx, hy - 0.075, hz - 0.055), [0.088, 0.125, 0.058], colours.hair, turn, 12)
  if (colours.scarf) cloth([[hy - 0.235, 0.1, 0.085], [hy - 0.2, 0.108, 0.094], [hy - 0.15, 0.094, 0.084], [hy - 0.135, 0.07, 0.062]], () => colours.scarf!)
}

/** Sets somebody's axes down at a spot, turned anticlockwise by so much from facing v. */
const stood = (at: Work['at'], u: number, v: number, turn: number, tall = 1): Place => {
  const [c, s, y] = [Math.cos(turn), Math.sin(turn), at(u, v)]
  return (x, up, z) => [u + (x * c + z * s) * tall, y + up * tall, v + (z * c - x * s) * tall]
}

/** Two who come home, arm in arm, on their way to the steps. */
export function couple({ k, at }: Work, u: number, v: number, turn: number) {
  const both = stood(at, u, v, turn)
  const beside = (by: number, tall: number): Place => (x, y, z) => both(by + x * tall, y * tall, z * tall)
  somebody(k, beside(-0.25, 0.97), {
    coat: [[0.47, 0.205, 0.165, -0.015], [0.52, 0.212, 0.172, -0.01], [0.75, 0.2, 0.155], [0.93, 0.186, 0.142], [1.09, 0.15, 0.116], [1.22, 0.166, 0.12], [1.35, 0.184, 0.118], [1.435, 0.172, 0.098], [1.48, 0.1, 0.074], [1.5, 0.05, 0.048]],
    arms: [[[-0.165, 1.385, 0], [-0.215, 1.13, -0.07], [-0.205, 0.89, 0.02]], [[0.165, 1.385, 0], [0.265, 1.14, -0.02], [0.37, 1.19, 0.17]]],
    feet: [[-0.075, 0.2, 0], [0.075, -0.2, 0.07]], legs: [0.07, 0.05, 0.036], head: [0.022, 1.645, 0.02], long: true,
    colours: { coat: '#a98f6c', hem: '#8f785a', legs: '#3d3a3e', skin: '#d6a98a', hair: '#5a3d2a', scarf: '#8a4a44' },
  })
  somebody(k, beside(0.25, 1.04), {
    coat: [[0.74, 0.2, 0.142], [0.78, 0.206, 0.148], [0.95, 0.195, 0.138], [1.1, 0.178, 0.126], [1.25, 0.196, 0.13], [1.37, 0.212, 0.126], [1.44, 0.196, 0.104], [1.49, 0.1, 0.076], [1.53, 0.066, 0.062]],
    arms: [[[-0.185, 1.395, 0], [-0.27, 1.13, -0.03], [-0.13, 1.12, 0.2]], [[0.185, 1.395, 0], [0.235, 1.12, 0.05], [0.215, 0.88, 0.18]]],
    feet: [[-0.085, -0.2, 0.07], [0.085, 0.2, 0]], legs: [0.09, 0.068, 0.056], head: [-0.014, 1.655, 0.02],
    colours: { coat: '#66705f', hem: '#576152', legs: '#5e564b', skin: '#c99878', hair: '#3a2e28' },
  })
}

/** Somebody at work in the beds, bent a little over a rake. */
export function gardener({ k, at }: Work, u: number, v: number, turn: number) {
  const place = stood(at, u, v, turn)
  somebody(k, place, {
    coat: [[0.8, 0.19, 0.14, -0.02], [0.84, 0.196, 0.146, -0.02], [1, 0.184, 0.136], [1.12, 0.172, 0.126, 0.02], [1.27, 0.19, 0.13, 0.05], [1.38, 0.2, 0.12, 0.08], [1.44, 0.18, 0.1, 0.1], [1.48, 0.09, 0.07, 0.11]],
    arms: [[[-0.2, 1.39, 0.08], [-0.27, 1.14, 0.17], [-0.06, 1.06, 0.36]], [[0.2, 1.39, 0.08], [0.25, 1.12, 0.2], [0.05, 0.9, 0.42]]],
    feet: [[-0.11, 0.1, 0], [0.11, -0.12, 0]], legs: [0.09, 0.07, 0.06], head: [0, 1.62, 0.17],
    colours: { coat: '#56683f', hem: '#4b5a37', legs: '#4f4a42', skin: '#b98563', hair: '#8c8478' },
  })
  limb(k, 'canvas', place(-0.1, 1.3, 0.28), place(0.16, 0.03, 0.86), 0.014, 0.014, '#a08258', 6)
  limb(k, 'canvas', place(-0.04, 0.03, 0.82), place(0.36, 0.03, 0.9), 0.016, 0.016, '#55595c', 5)
}
