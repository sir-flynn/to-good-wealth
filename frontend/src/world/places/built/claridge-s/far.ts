import type { Point, Spot } from '../../kit/building/Faces'
import { wall } from '../../kit/building/Walls'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import type { Work } from '../kind'
import { COLOURS, DOOR, MIDDLE, NORTH, TURN } from './measures'

const RAD = Math.PI / 180

/** The one tall thing over the roofs: a slim round tower with decks for aerials and a drum of glass. It stands 1160 m off, in the north-east. */
export const MAST = (() => {
  const a = (31 - 90 + TURN) * RAD
  return [Math.cos(a) * 1160, Math.sin(a) * 1160] as const
})()

export function mast({ k, at }: Work) {
  const [u, v] = MAST
  const y = at(u, v)
  k.group = 'own far mast'
  k.lathe('curtain', u, v, [[8, y - 4], [8, y + 104]], '#8f9aa0', 14)
  k.lathe('steel', u, v, [[4, y + 104], [4, y + 138]], '#8f9294', 10)
  for (const h of [107, 114, 121, 128]) k.lathe('steel', u, v, [[4, y + h], [9.5, y + h + 0.2], [9.5, y + h + 1.4], [4, y + h + 1.6]], '#a9acae', 14)
  k.lathe('curtain', u, v, [[5, y + 137], [10.5, y + 139], [10.5, y + 158], [8, y + 160], [8, y + 167], [3, y + 168]], '#7d8b93', 16)
  k.lathe('steel', u, v, [[3, y + 168], [2, y + 177], [0, y + 177]], '#8f9294', 8)
}

/** Four plain cloths on short poles that slant out over the door. */
export function flags({ k, to }: Work) {
  k.group = 'own poles'
  const W = wall([MIDDLE.from, NORTH - MIDDLE.out - 0.35], [MIDDLE.to, NORTH - MIDDLE.out - 0.35])
  const [position, normal, color, hang]: number[][] = [[], [], [], []]
  const middle = DOOR - MIDDLE.from
  ;[-3.3, -1.25, 1.25, 3.3].forEach((d, n) => {
    const [foot, tip] = [[middle + d, 8.35, 0.05], [middle + d * 1.42, 10.4, 2.9]] as const // they fan out, or whoever stands before the door sees them edge on
    const on = (t: number, by = 0, down = 0): Point => W.at(foot[0] + (tip[0] - foot[0]) * t + by, foot[1] + (tip[1] - foot[1]) * t - down, foot[2] + (tip[2] - foot[2]) * t)
    for (const [a, b, c, e] of [[-1, 0, 0, 1], [0, 1, 1, 0], [1, 0, 0, -1], [0, -1, -1, 0]]) k.quad('painted', on(0, a * 0.045, b * 0.045), on(0, c * 0.045, e * 0.045), on(1, c * 0.03, e * 0.03), on(1, a * 0.03, b * 0.03), '#d8d3c6')
    const [u, v] = W.spot(tip[0], tip[2])
    k.lathe('gilt', u, v, [[0, tip[1] - 0.02], [0.09, tip[1] + 0.07], [0, tip[1] + 0.17]], COLOURS.gilt, 8)
    // the cloth hangs from the pole, in soft folds that deepen as it falls
    const [A, D] = k.fine ? [12, 9] : [6, 4]
    const at = (i: number, j: number): Point => {
      const [t, fall] = [0.3 + 0.66 * i / A, j / D]
      const fold = Math.sin(i / A * 11 + n * 2) * 0.13 * fall + Math.sin(i / A * 5 + fall * 3 + n) * 0.08 * fall
      return on(t - 0.06 * fall * Math.sin(i / A * 3), fold, 1.75 * fall * (1 - 0.06 * Math.sin(i / A * 9 + n)))
    }
    const tone = n % 2 ? COLOURS.green : COLOURS.awning
    const rgb = [1, 3, 5].map((i) => (parseInt(tone.slice(i, i + 2), 16) / 255) ** 2.2)
    for (let i = 0; i < A; i++) for (let j = 0; j < D; j++) for (const [p, q] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) {
      const here = at(i + p, j + q)
      const [x, y, z] = [at(i + p + 0.5, j + q), at(i + p, j + q + 0.5), here]
      const [a, b] = [x.map((value, m) => value - z[m]), y.map((value, m) => value - z[m])]
      const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
      const long = Math.hypot(...cross) || 1
      position.push(...here)
      normal.push(...cross.map((value) => value / long))
      color.push(...rgb)
      hang.push((j + q) / D)
    }
  })
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), color: values(color, 3), hang: values(hang, 1) }), { name: 'own flags', frame: 'building', finish: 'banner', casts: true, receives: true })
}

/** The roofs of the city beyond what the map tells of, terrace behind terrace until the haze takes them, with a steeple here and there. */
export function city({ k, to, at, whole }: Work) {
  const random = chance(1666)
  const [walls, lids] = [new Mass(true), new Mass()]
  const tones = ['#8b6a50', '#7d5b45', '#cfc8b8', '#bfb5a2', '#8f5a48', '#94735a']
  const [FROM, TO] = [690, 2100]
  k.group = 'own far steeples'
  for (let i = 0; i < (whole ? 620 : 110); i++) {
    const a = random() * Math.PI * 2
    const r = FROM + (TO - FROM) * random() ** 1.3
    const [u, v] = [Math.sin(a) * r, Math.cos(a) * r]
    if (Math.hypot(u - MAST[0], v - MAST[1]) < 70) continue
    const [long, deep, high] = [(whole ? 46 : 80) + random() * 60, 13 + random() * 8, 14 + random() * 9 + (random() < 0.06 ? 16 : 0)]
    const y = at(u, v)
    const box = random() < 0.5 ? rect(u - long / 2, v - deep / 2, u + long / 2, v + deep / 2) : rect(u - deep / 2, v - long / 2, u + deep / 2, v + long / 2)
    const tone = tones[Math.floor(random() * tones.length)]
    box.forEach((p, n) => {
      const q = box[(n + 1) % 4]
      const [mid, out]: Spot[] = [[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [q[1] - p[1], p[0] - q[0]]]
      if (mid[0] * out[0] + mid[1] * out[1] < 0) walls.wall(p, q, y - 6, y, y + high, tone, [3.2, 3.4, Math.floor(high / 3.4), random() * 90 + 2]) // the sides that look this way
    })
    lids.cap(box, y + high, random() < 0.5 ? '#5c5f66' : '#6d6a66')
    if (whole && i % 31 === 0) k.lathe('ashlar', u, v, [[3.4, y], [3.4, y + 32], [2.6, y + 34], [0, y + 58]], '#b9b1a1', 6)
  }
  to.add(walls.shape()!, { name: 'own far town', frame: 'building', finish: 'facade' })
  to.add(lids.shape()!, { name: 'own far roofs', frame: 'building', finish: 'lead' })
}
