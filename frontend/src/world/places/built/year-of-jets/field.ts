import { Color, PlaneGeometry, SphereGeometry } from 'three'
import type { Spot } from '../../kit/building/Faces'
import { fromGeometry } from '../../kit/shape'
import type { Work } from '../kind'
import { mix, type Pencil, standing } from './draw'
import { jet, OWN } from './jet'
import { byJet, GRASS, HARES, JET, LIFTING } from './measures'

/** A light in the field: where, how large, and its colour. */
export interface Light { at: readonly [u: number, y: number, v: number]; size: number; colour: string; glow?: number }

/** Sets lights down, each a small bright drop with a glow about it. */
export function shining({ to }: Work, name: string, lights: readonly Light[]) {
  const colours = lights.map(({ colour }) => new Color(colour))
  const drop = to.shape('drop of light', () => fromGeometry(new SphereGeometry(1, 5, 3), ['position', 'normal']))
  to.crowd(drop, lights.map(({ at, size }, i) => ({ at, size, colour: colours[i] })), { name: `own ${name}`, frame: 'building', finish: 'bulb' })
  to.crowd(to.shape('halo', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), lights.map(({ at, size, glow = 9 }, i) => ({ at, size: size * glow, colour: colours[i] })), { name: `own ${name} glow`, frame: 'building', finish: 'halo' })
}

/** A spot of an aircraft's own axes, out in the field. */
const placed = ({ place }: Pencil, x: number, y: number, z: number): Light['at'] => {
  const { elements: e } = place
  return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]
}
/** `tips` is how far those at the ends of her wings glow: little on the one that people walk round. */
const ofAircraft = (pen: Pencil, tips: number): Light[] => [
  { at: placed(pen, 15.1, 4.3, -7), size: 0.08, colour: '#ff3626', glow: tips }, { at: placed(pen, -15.1, 4.3, -7), size: 0.08, colour: '#2ee07a', glow: tips },
  { at: placed(pen, 0, 4.06, 3.45), size: 0.05, colour: '#ff3c20', glow: 8 }, { at: placed(pen, 0, 7.66, -14.8), size: 0.08, colour: '#fff2dc', glow: 9 },
]

/** A brown hare, no longer than an arm: up on its haunches to listen, or flat in the grass. */
function hare(pen: Pencil, up: boolean, fine: boolean) {
  const n = (many: number) => (Math.max(3, Math.round(many * (fine ? 0.68 : 0.55))))
  const [FUR, PALE, DARK] = ['#cda274', '#eadbbd', '#3a2b20']
  const body = pen.within(0, up ? 0.2 : 0.13, 0, 0, up ? -0.95 : -0.12)
  body.soft('skin', [-0.085, -0.1, -0.24], [0.085, 0.1, 0.2], FUR, 0.85, n(8))
  pen.soft('skin', [-0.11, 0.0, -0.2], [-0.02, 0.2, 0.05], FUR, 0.85, n(6)) // haunches
  pen.soft('skin', [0.02, 0.0, -0.2], [0.11, 0.2, 0.05], FUR, 0.85, n(6))
  pen.soft('skin', [-0.035, 0.05, -0.27], [0.035, 0.13, -0.19], PALE, 0.9, n(5))
  for (const side of [-1, 1]) {
    pen.tube('skin', up ? [[side * 0.045, 0.3, 0.1], [side * 0.05, 0.16, 0.15], [side * 0.05, 0.02, 0.14]] : [[side * 0.045, 0.1, 0.12], [side * 0.05, 0.05, 0.19], [side * 0.05, 0.015, 0.24]], [0.028, 0.02, 0.016], FUR, 6, n(2))
    pen.soft('skin', [side * 0.07 - 0.03, 0, -0.08], [side * 0.07 + 0.03, 0.035, 0.12], FUR, 0.8, n(4))
  }
  const head = pen.within(0, up ? 0.415 : 0.24, up ? 0.15 : 0.22)
  head.soft('skin', [-0.05, -0.055, -0.06], [0.05, 0.055, 0.095], FUR, 0.9, n(7))
  head.soft('skin', [-0.03, -0.045, 0.05], [0.03, 0.015, 0.115], PALE, 0.9, n(5))
  for (const side of [-1, 1]) {
    head.soft('skin', [side * 0.045 - 0.01, 0.002, 0.02], [side * 0.045 + 0.01, 0.026, 0.046], DARK, 0.9, n(4))
    const lean = up ? 0.02 : -0.09
    head.sheet('skin', n(6), n(6), (a, b) => { // the long ears, hollow in front, with dark tips
      const [t, w] = [mix(-1, 1, a), 0.026 * Math.sin(Math.PI * Math.min(0.97, 0.12 + 0.86 * b)) ** 0.7]
      return [side * (0.026 + 0.03 * b) + t * w, 0.04 + b * 0.19 * (up ? 1 : 0.75), -0.03 + b * lean - (1 - t * t) * 0.014]
    }, (_, b) => (b > 0.84 ? DARK : '#dcb488'))
  }
}

/** What lives and moves out here: an aircraft that has just left the runway, and hares that have seen it all before. */
export function alive(work: Work) {
  const { k, whole, detail } = work
  k.group = 'own lifting jet'
  const { at, y, turn, lean } = LIFTING
  const pen = standing(k, at, y, turn).within(0, 0, 0, 0, lean)
  jet(pen, whole ? 1 : 0, { ...OWN, fin: '#20566b', sweep: '#8fc0c6' })
  shining(work, 'lights of aircraft', [
    ...ofAircraft(pen, 9), ...ofAircraft(standing(k, JET.at, 0, JET.turn), 6),
    ...[-1.6, 1.6].map((x): Light => ({ at: placed(pen, x, 1.5, 5.6), size: 0.16, colour: '#fff3d8', glow: 16 })), { at: placed(pen, 0, 1.1, 12.1), size: 0.13, colour: '#fff3d8', glow: 16 },
  ])
  k.group = 'own hares'
  for (const { at: where, turn: way, up } of detail.shadows ? HARES : HARES.slice(0, 4)) hare(standing(k, where, GRASS, way, 1.25), up, whole)
}

/** Lights let into the concrete along the way in from the gap behind, and along the line that leads to her stand. */
export const LET_IN: readonly Spot[] = [
  ...Array.from({ length: 7 }, (_, i): Spot => [-15.5, -8 - i * 10]), ...Array.from({ length: 7 }, (_, i): Spot => [0, -14 - i * 10]),
  ...[-15, -24, -33, -42, -51, -60].map((ahead): Spot => byJet(-9 + ahead * 0.16, 27 + (ahead + 15) * 0.2)),
]
