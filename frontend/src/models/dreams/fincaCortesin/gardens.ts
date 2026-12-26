import { Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { jointed } from '../../kit/people/jointed'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { cypress } from '../../kit/plants/sprays'
import { orangeTree } from './courtyards'
import * as F from './finishes'
import { gardenPalm, oldOlive } from './planting'

const TURF = 0.082

/** An uneven rounded outline, for greens and bunkers. */
function pool(x: number, z: number, rx: number, rz: number, wobble: number, points: number): PlanPoint[] {
  return Array.from({ length: points }, (_, i): PlanPoint => {
    const turn = (i / points) * Math.PI * 2
    const r = 1 + wobble * Math.sin(turn * 3 + x * 9) + wobble * 0.6 * Math.cos(turn * 2 + z * 5)
    return [x + Math.cos(turn) * rx * r, z + Math.sin(turn) * rz * r]
  })
}

function golf(s: Sculptor, high: boolean): void {
  const points = high ? 24 : 12
  prism(s, pool(1.14, -0.62, 0.21, 0.7, 0.07, points), 0.07, TURF + 0.004, F.lawnStripe)
  prism(s, pool(1.13, -1.02, 0.17, 0.24, 0.08, points), 0.07, TURF + 0.014, F.green)
  for (const [x, z, rx, rz] of [[1.35, -0.7, 0.05, 0.1], [0.95, -0.62, 0.045, 0.09], [1.31, -1.3, 0.08, 0.05]]) {
    prism(s, pool(x, z, rx * 1.25, rz * 1.18, 0.12, points), 0.07, TURF + 0.012, F.lawn)
    prism(s, pool(x, z, rx, rz, 0.12, points), 0.07, TURF + 0.015, F.bunker)
  }
  const [px, pz, top] = [1.15, -1.1, TURF + 0.014]
  limb(s, new Vector3(px, top, pz), new Vector3(px, top + 0.3, pz), 0.0035, 0.0035, 4, F.limewash)
  box(s, [px, px + 0.075], [top + 0.245, top + 0.295], [pz - 0.002, pz + 0.002], F.blossom)
  limb(s, new Vector3(px, top + 0.001, pz + 0.004), new Vector3(px, top + 0.002, pz + 0.004), 0.012, 0, 8, P.bronze)
  box(s, [px + 0.035, px + 0.043], [top, top + 0.008], [pz + 0.13, pz + 0.138], P.linen)
  const cloth = finish('#5b6390', 0.8)
  placed(s, at(px + 0.1, top, pz + 0.17, 0.085, { yaw: -Math.PI / 2 }), (g) => {
    jointed(g, { hips: [0, 0.92, -0.1], chest: [0, 1.36, 0.06], head: [0, 1.62, 0.2], knee: [0.13, 0.5, 0], foot: [0.15, 0.04, -0.05], elbow: [0.2, 1.06, 0.2], hand: [0.03, 0.84, 0.32] },
      { coat: P.linen, legs: cloth, boots: cloth, hat: P.linen, skin: P.sandstone }, high)
    limb(g, new Vector3(0, 0.86, 0.32), new Vector3(0, 0.03, 0.62), 0.018, 0.018, 4, P.bronze)
    box(g, [-0.03, 0.1], [0.01, 0.06], [0.58, 0.64], P.bronze)
  })
}

function lounger(s: Sculptor, x: number, z: number, yaw: number): void {
  placed(s, at(x, 0.095, z, 1, { yaw }), (l) => {
    box(l, [-0.018, 0.018], [0, 0.022], [-0.05, 0.035], P.linen)
    box(l, [-0.018, 0.018], [-0.003, 0.006], [0, 0.05], P.linen, { matrix: at(0, 0.017, 0.033, 1, { pitch: -0.75 }) })
  })
}

/** The long dark pool, brick terrace, palms, white day beds and loungers. */
function bathing(s: Sculptor, high: boolean, random: Random): void {
  box(s, [-0.14, 1.4], [0.06, 0.095], [0.62, 1.4], F.terracotta)
  box(s, [0.09, 1.21], [0.06, 0.103], [0.875, 1.145], F.cloisterStone)
  box(s, [0.105, 1.195], [0.09, 0.105], [0.89, 1.13], F.darkPool)
  const palms = high ? [0.12, 0.48, 0.84, 1.24] : [0.2, 0.65, 1.1]
  for (const x of palms) for (const z of [0.72, 1.3]) gardenPalm(s, new Vector3(x, 0.09, z), 0.3 + random() * 0.05, high, random)
  for (const x of [0.3, 0.66, 1.04]) {
    for (const side of [-0.028, 0.028]) {
      lounger(s, x + side, 0.8, 0)
      if (high) lounger(s, x + side, 1.215, Math.PI)
    }
  }
  for (const x of [0.66, 1.04]) {
    const [y, z] = [0.095, 1.335]
    box(s, [x - 0.05, x + 0.05], [y, y + 0.03], [z - 0.035, z + 0.035], P.linen, { bevel: high ? 0.006 : 0 })
    for (const dx of [-0.055, 0.055]) for (const dz of [-0.04, 0.04]) box(s, [x + dx - 0.003, x + dx + 0.003], [y, y + 0.11], [z + dz - 0.003, z + dz + 0.003], F.limewash)
    box(s, [x - 0.062, x + 0.062], [y + 0.11, y + 0.118], [z - 0.047, z + 0.047], F.limewash)
  }
}

/** Dinner under the old olives: one long cloth, lamps down the middle. */
function supper(s: Sculptor, high: boolean): void {
  const [x, z, y] = [-0.72, 0.92, TURF]
  box(s, [x - 0.24, x + 0.24], [y, y + 0.05], [z - 0.045, z + 0.045], P.linen)
  for (let i = 0; i < 5; i++) {
    const lx = x - 0.19 + i * 0.095
    box(s, [lx - 0.009, lx + 0.009], [y + 0.058, y + 0.074], [z - 0.009, z + 0.009], P.bulb)
    for (const side of [-1, 1]) {
      const [near, far] = [z + side * 0.062, z + side * 0.088]
      box(s, [lx - 0.014, lx + 0.014], [y, y + 0.03], [Math.min(near, far), Math.max(near, far)], P.timberDeck)
      if (high) box(s, [lx - 0.014, lx + 0.014], [y + 0.03, y + 0.065], [z + side * 0.086 - 0.003, z + side * 0.086 + 0.003], P.timberDeck)
    }
  }
}

export function gardens(s: Sculptor, high: boolean, random: Random): void {
  box(s, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(s, [-1.43, 1.43], [0.06, TURF], [-1.43, 1.43], F.lawn)
  for (let i = 0; i < 5; i++) box(s, [-1.38 + i * 0.24, -1.26 + i * 0.24], [0.07, TURF + 0.002], [0.5, 1.41], F.lawnStripe)
  golf(s, high)
  bathing(s, high, random)
  supper(s, high)
  oldOlive(s, new Vector3(-1.14, TURF, 0.68), 0.46, high, random)
  oldOlive(s, new Vector3(-0.28, TURF, 0.72), 0.44, high, random)
  oldOlive(s, new Vector3(-1.2, TURF, 1.22), 0.36, high, random)
  oldOlive(s, new Vector3(-0.42, TURF, 1.24), 0.34, high, random)
  const flames: [number, number, number][] = [[0.8, -1.32, 0.66], [0.8, -1.12, 0.58], [0.8, -0.92, 0.62], [0.8, 0.22, 0.6], [0.96, 0.3, 0.5], [1.12, 0.36, 0.56], [1.28, 0.36, 0.5], [-1.38, 0.42, 0.52]]
  for (const [x, z, height] of flames) cypress(s, new Vector3(x, TURF, z), height, high, F.cypressLeaf, random)
  for (const x of [-1.0, -0.86, -0.56, -0.42]) orangeTree(s, x, TURF, 0.53, 0.035, false, random)
  box(s, [-0.12, 0.66], [TURF, 0.13], [0.44, 0.49], F.orangeLeaf, { bevel: high ? 0.01 : 0 })
}
