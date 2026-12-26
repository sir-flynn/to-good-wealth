import { SphereGeometry, Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import { bulb, linen } from '../../sculpt/palette'
import type { PlanPoint } from '../../sculpt/prism'
import { prism } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { chalk, mownDark, mownLight, netting } from './finishes'

/** 105 m by 68 m, the usual full size, at one scale throughout. */
export const HALF_LENGTH = 0.945
export const HALF_WIDTH = 0.612
const METRE = HALF_LENGTH / 52.5
export const PITCH_Z = 0.4
export const GRASS = 0.112
const LINE = GRASS + 0.0022
const THIN = 0.0042

type Rect = readonly [x0: number, x1: number, z0: number, z1: number]

/** The four sides of a box of chalk, in metres from the centre spot. */
function outline(s: Sculptor, [x0, x1, z0, z1]: Rect): void {
  const strip = (a: number, b: number, c: number, d: number) =>
    box(s, [a * METRE - THIN / 2, b * METRE + THIN / 2], [GRASS - 0.004, LINE], [PITCH_Z + c * METRE - THIN / 2, PITCH_Z + d * METRE + THIN / 2], chalk)
  strip(x0, x1, z0, z0)
  strip(x0, x1, z1, z1)
  strip(x0, x0, z0, z1)
  strip(x1, x1, z0, z1)
}

function arc(s: Sculptor, x: number, radius: number, from: number, to: number, pieces: number): void {
  const at = (i: number, r: number): PlanPoint => {
    const angle = from + ((to - from) * i) / pieces
    return [x * METRE + Math.cos(angle) * r, PITCH_Z + Math.sin(angle) * r]
  }
  const [inner, outer] = [radius * METRE - THIN / 2, radius * METRE + THIN / 2]
  for (let i = 0; i < pieces; i++) prism(s, [at(i, inner), at(i + 1, inner), at(i + 1, outer), at(i, outer)], GRASS - 0.002, LINE, chalk)
}

/** Posts, bar and a net of fine cord, a little over scale so they read from a distance. */
function goal(s: Sculptor, side: number, high: boolean): void {
  const [x, half, tall, deep] = [side * HALF_LENGTH, 0.085, 0.058, 0.045]
  const at = (out: number, up: number, along: number) => new Vector3(x + side * out, GRASS + up, PITCH_Z + along)
  for (const z of [-half, half]) limb(s, at(0, 0, z), at(0, tall, z), 0.0035, 0.0035, 5, chalk)
  limb(s, at(0, tall, -half), at(0, tall, half), 0.0035, 0.0035, 5, chalk)
  const cords = high ? 9 : 4
  for (let i = 0; i <= cords; i++) {
    const z = -half + (2 * half * i) / cords
    limb(s, at(0, tall, z), at(deep * 0.45, tall, z), 0.0009, 0.0009, 3, netting)
    limb(s, at(deep * 0.45, tall, z), at(deep, 0, z), 0.0009, 0.0009, 3, netting)
  }
  for (const t of high ? [0, 0.33, 0.66, 0.98] : [0, 0.9]) {
    const out = deep * (0.45 + 0.55 * t)
    limb(s, at(out, tall * (1 - t), -half), at(out, tall * (1 - t), half), 0.0009, 0.0009, 3, netting)
  }
}

export function pitch(s: Sculptor, high: boolean): void {
  const strips = 14
  const [reach, wide] = [HALF_LENGTH + 0.04, HALF_WIDTH + 0.035]
  for (let i = 0; i < strips; i++) {
    const x = -reach + (2 * reach * i) / strips
    box(s, [x, x + (2 * reach) / strips], [0.08, GRASS], [PITCH_Z - wide, PITCH_Z + wide], i % 2 ? mownDark : mownLight)
  }
  outline(s, [-52.5, 52.5, -34, 34])
  outline(s, [0, 0, -34, 34])
  for (const side of [-1, 1]) {
    const area = (depth: number, half: number): Rect => [side > 0 ? 52.5 - depth : -52.5, side > 0 ? 52.5 : -52.5 + depth, -half, half]
    outline(s, area(16.5, 20.15))
    outline(s, area(5.5, 9.15))
    const swing = 0.925
    const middle = side > 0 ? Math.PI : 0
    arc(s, side * 41.5, 9.15, middle - swing, middle + swing, high ? 10 : 5)
    box(s, [side * 41.5 * METRE - 0.005, side * 41.5 * METRE + 0.005], [GRASS, LINE], [PITCH_Z - 0.005, PITCH_Z + 0.005], chalk)
    goal(s, side, high)
    for (const end of [-1, 1]) {
      const corner = new Vector3(side * HALF_LENGTH, GRASS, PITCH_Z + end * HALF_WIDTH)
      limb(s, corner, corner.clone().add(new Vector3(0, 0.04, 0)), 0.0018, 0.0018, 3, linen)
      box(s, [corner.x, corner.x + 0.018], [GRASS + 0.028, GRASS + 0.041], [corner.z - 0.0012, corner.z + 0.0012], bulb)
    }
  }
  arc(s, 0, 9.15, 0, Math.PI * 2, high ? 36 : 18)
  s.add(new SphereGeometry(0.0085, 8, 6), linen, new Matrix4().setPosition(0, GRASS + 0.0085, PITCH_Z))
}
