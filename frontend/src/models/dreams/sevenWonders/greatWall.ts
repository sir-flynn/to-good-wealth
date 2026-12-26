import { box } from '../../sculpt/box'
import type { Sculptor } from '../../sculpt/Sculptor'
import { ground } from '../../kit/ground/ground'
import { place } from '../../kit/placing/place'
import { placed } from '../../kit/placing/placed'
import { signedNoise } from '../../sculpt/noise'
import { forest, limestone, litOpening, meadow, travertine } from './finishes'

const LENGTH = 0.86
const HALF = 0.032

const swing = (z: number) => 0.13 * Math.sin((z / LENGTH) * Math.PI * 2.3 + 0.5)
const ridge = (z: number) => 0.19 + 0.09 * Math.sin((z / LENGTH) * Math.PI * 2.6 - 0.9) + 0.05 * Math.cos(z * 13)

/** Merlons along both edges of a run that lies along z. */
function battlements(s: Sculptor, half: number, from: number, to: number, y: number, count: number): void {
  const step = (to - from) / count
  for (let i = 0; i < count; i++) {
    const z = from + (i + 0.25) * step
    for (const x of [-half, half - 0.008]) box(s, [x, x + 0.008], [y, y + 0.014], [z, z + step * 0.5], travertine)
  }
}

/** The Great Wall near Beijing: a crenellated road along a wooded ridge, a watchtower on every rise. */
export function greatWall(s: Sculptor, high: boolean): void {
  const end = LENGTH / 2
  ground(s, [-0.33, 0.33], [-end - 0.03, end + 0.03], high ? [18, 26] : [8, 11], (x, z) => {
    const across = Math.abs(x - swing(z))
    const ends = Math.min(1, (end + 0.03 - Math.abs(z)) * 14)
    const crest = Math.max(0, ridge(z) - Math.max(0, across - HALF) * 0.95) * Math.min(1, (0.33 - Math.abs(x)) * 9)
    return crest * ends * (1 + 0.12 * signedNoise(x * 16, z * 16)) - 0.012
  }, (x, _y, z) => (signedNoise(x * 11, z * 11, 4) > 0.1 ? meadow : forest))

  const pieces = high ? 14 : 7
  const at = (i: number) => {
    const z = -end + (LENGTH * i) / pieces
    return { x: swing(z), y: ridge(z), z }
  }
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [at(i), at(i + 1)]
    const length = Math.hypot(b.x - a.x, b.z - a.z)
    const top = (a.y + b.y) / 2 + 0.045
    placed(s, place((a.x + b.x) / 2, 0, (a.z + b.z) / 2, Math.atan2(b.x - a.x, b.z - a.z)), (run) => {
      const half = length / 2 + 0.008
      box(run, [-HALF, HALF], [top - 0.13, top], [-half, half], limestone)
      battlements(run, HALF, -length / 2, length / 2, top, high ? 3 : 1)
    })
  }
  for (const share of [0.03, 0.42, 0.74]) {
    const i = share * pieces
    const { x, y, z } = at(i)
    const next = at(i + 0.5)
    placed(s, place(x, y - 0.06, z, Math.atan2(next.x - x, next.z - z)), (tower) => {
      box(tower, [-0.05, 0.05], [0, 0.18], [-0.048, 0.048], limestone, { bevel: high ? 0.004 : 0 })
      box(tower, [-0.055, 0.055], [0.178, 0.188], [-0.053, 0.053], travertine)
      battlements(tower, 0.055, -0.053, 0.053, 0.188, high ? 4 : 2)
      for (const side of [-1, 1]) {
        for (const across of [-0.026, 0, 0.026]) {
          box(tower, [side * 0.05 - 0.002, side * 0.05 + 0.002], [0.128, 0.152], [across - 0.007, across + 0.007], litOpening)
        }
        box(tower, [-0.012, 0.012], [0.106, 0.145], [side * 0.048 - 0.002, side * 0.048 + 0.002], litOpening)
      }
    })
  }
}
