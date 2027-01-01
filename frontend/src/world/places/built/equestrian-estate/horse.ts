import { Vector3 } from 'three'
import type { Ring, Skin } from './loft'

type Point = readonly [y: number, z: number]
/** Knee or hock, fetlock and toe. */
type Leg = readonly [Point, Point, Point]
export interface Pose { crest: Point; poll: Point; muzzle: Point; fore: readonly [Leg, Leg]; hind: readonly [Leg, Leg]; tail: readonly [Point, Point] }
export interface Coat { body: string; belly: string; points: string; mane: string; nose: string; /** How many white socks, and whether it has a blaze. */ socks?: number; blaze?: boolean }

export const COATS = {
  bay: { body: '#43291d', belly: '#533527', points: '#1f1715', mane: '#1a1413', nose: '#2b1d19', blaze: true, socks: 1 },
  dark: { body: '#43281c', belly: '#543526', points: '#191312', mane: '#151010', nose: '#221815' },
  chestnut: { body: '#5d3b28', belly: '#6e4b36', points: '#523321', mane: '#7a543a', nose: '#5b3526', blaze: true, socks: 2 },
  grey: { body: '#c4c0b8', belly: '#d2cec5', points: '#7f7c7a', mane: '#dad6cc', nose: '#5d5959' },
  gilt: { body: '#c9973a', belly: '#c9973a', points: '#c9973a', mane: '#c9973a', nose: '#c9973a' },
} satisfies Record<string, Coat>

const standFore: Leg = [[0.5, 0.52], [0.15, 0.51], [0, 0.57]]
const standHind: Leg = [[0.56, -0.76], [0.17, -0.7], [0, -0.63]]
const standing: Pose = {
  crest: [1.72, 0.86], poll: [2.05, 1.08], muzzle: [1.62, 1.46],
  fore: [standFore, [[0.5, 0.57], [0.15, 0.58], [0, 0.65]]], hind: [standHind, [[0.55, -0.86], [0.17, -0.84], [0, -0.77]]], tail: [[1.16, -1], [0.5, -0.96]],
}
export const POSES = {
  standing,
  /** One hind hoof at rest and the head low, as they doze. */
  resting: { ...standing, crest: [1.56, 0.94], poll: [1.74, 1.24], muzzle: [1.22, 1.5], hind: [standHind, [[0.58, -0.74], [0.22, -0.62], [0.05, -0.56]]] },
  grazing: { crest: [1.1, 1.02], poll: [0.68, 1.26], muzzle: [0.1, 1.36], fore: [standFore, [[0.53, 0.66], [0.16, 0.78], [0, 0.86]]], hind: [standHind, [[0.55, -0.86], [0.17, -0.84], [0, -0.77]]], tail: standing.tail },
  walking: {
    crest: [1.68, 0.9], poll: [1.94, 1.18], muzzle: [1.46, 1.5],
    fore: [[[0.56, 0.72], [0.2, 0.84], [0.04, 0.94]], [[0.5, 0.42], [0.17, 0.22], [0, 0.26]]], hind: [[[0.55, -0.62], [0.16, -0.46], [0, -0.38]], [[0.6, -0.96], [0.22, -1.08], [0.04, -1.04]]], tail: [[1.2, -1.04], [0.62, -1.06]],
  },
  /** Knees up and tight, hind legs trailing: the moment over the top of a fence. */
  jumping: {
    crest: [1.6, 0.98], poll: [1.76, 1.34], muzzle: [1.36, 1.7],
    fore: [[[1.0, 0.98], [0.74, 0.74], [0.66, 0.64]], [[0.94, 1.0], [0.64, 0.8], [0.56, 0.7]]], hind: [[[0.78, -1.08], [0.64, -1.48], [0.68, -1.64]], [[0.72, -1.04], [0.54, -1.42], [0.58, -1.58]]], tail: [[1.42, -1.2], [1.28, -1.62]],
  },
} satisfies Record<string, Pose>

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const ring = ([y, z]: Point, x: number, w: number, h: number, colour?: string): Ring => [x, y, z, w, h, colour]

function neckAndHead(s: Skin, { crest, poll, muzzle }: Pose, coat: Coat, fine: boolean, collar?: string) {
  const sides = fine ? 12 : 7
  const steps = fine ? 3 : 1
  const root: Point = [1.32, 0.54]
  s.tube([ring([1.27, 0.4], 0, 0.15, 0.25), ring(root, 0, 0.155, 0.275), ring(mix(root, crest, 0.55), 0, 0.105, 0.235), ring(crest, 0, 0.078, 0.175), ring(mix(crest, poll, 0.65), 0, 0.068, 0.135), ring(poll, 0, 0.06, 0.09)], { sides, steps, colour: coat.body })
  const along = new Vector3(0, muzzle[0] - poll[0], muzzle[1] - poll[1]).normalize()
  const back: Point = [poll[0] - along.y * 0.06, poll[1] - along.z * 0.06]
  // the underside of the head, where the jaw is, points to the chest
  const under: Point = [-along.z, along.y]
  const down = (t: number, by: number): Point => { const [y, z] = mix(back, muzzle, t); return [y + under[0] * by, z + under[1] * by] }
  s.tube([ring(down(0, 0), 0, 0.045, 0.05), ring(down(0.12, 0.015), 0, 0.08, 0.1), ring(down(0.3, 0.03), 0, 0.094, 0.137), ring(down(0.46, 0.022), 0, 0.078, 0.118), ring(down(0.64, 0), 0, 0.055, 0.078), ring(down(0.82, 0), 0, 0.053, 0.066, coat.body), ring(down(0.93, 0.004), 0, 0.058, 0.064, coat.nose), ring(down(1, 0.008), 0, 0.036, 0.042)],
    { sides, steps, colour: coat.body, mark: coat.blaze ? (t, round) => (t > 0.25 && t < 0.86 && Math.abs(round - 0.25) < 0.06 ? '#ddd6c8' : undefined) : undefined })
  for (const x of [-1, 1]) {
    const foot = new Vector3(x * 0.042, poll[0] + 0.045, poll[1] - 0.005)
    const tip = foot.clone().addScaledVector(along, -0.13).add(new Vector3(x * 0.022, 0.05, 0.015))
    const half = foot.clone().lerp(tip, 0.45)
    s.tube([[foot.x, foot.y, foot.z, 0.022, 0.018, coat.body], [half.x, half.y, half.z, 0.03, 0.018], [tip.x, tip.y, tip.z, 0.004, 0.004, coat.points]], { sides: fine ? 6 : 4, steps: fine ? 2 : 1 })
    if (!fine) continue
    const eye = down(0.27, -0.035)
    s.ball(x * 0.083, eye[0], eye[1], 0.016, 0.022, 0.024, '#0d0908', 6)
    const nostril = down(0.94, -0.022)
    s.ball(x * 0.049, nostril[0], nostril[1], 0.01, 0.019, 0.016, '#120c0b', 5)
  }
  // the mane is pulled short and lies to the right, with a forelock between the ears
  const locks = fine ? 15 : 6
  const over = (t: number): Point => { const line = t < 0.5 ? mix([1.52, 0.4], crest, t * 2) : mix(crest, poll, t * 2 - 1); const half = t < 0.5 ? 0.06 + t * 0.2 : 0.16 - (t - 0.5) * 0.14; const way = t < 0.5 ? [crest[0] - 1.3, crest[1] - 0.54] : [poll[0] - crest[0], poll[1] - crest[1]]; const size = Math.hypot(...way); return [line[0] + way[1] / size * half, line[1] - way[0] / size * half] }
  const [top, low, far] = [[], [], []] as Vector3[][]
  for (let i = 0; i <= locks; i++) {
    const [y, z] = over(i / locks)
    top.push(new Vector3(-0.012, y + 0.018, z))
    low.push(new Vector3(0.075 + (i % 2) * 0.012, y - 0.1 - (i % 3) * 0.02, z + 0.015))
    far.push(new Vector3(-0.045, y - 0.035, z))
  }
  s.sheet(top, low, coat.mane)
  s.sheet(top, far, coat.mane)
  const brow = down(0.05, -0.1)
  const end = down(0.3, -0.125)
  s.tube([[0, brow[0], brow[1], 0.035, 0.022, coat.mane], [0.012, end[0], end[1], 0.008, 0.008]], { sides: 5, steps: 1 })
  if (!collar || !fine) return
  for (const t of [0.1, 0.62]) { // a headcollar or a bridle
    const [[y0, z0], w, h] = [down(t, t < 0.5 ? 0.02 : 0), t < 0.5 ? 0.079 : 0.061, t < 0.5 ? 0.1 : 0.087]
    s.tube([-0.5, 0.5].map((e): Ring => [0, y0 + along.y * e * 0.028, z0 + along.z * e * 0.028, w, h]), { sides, steps: 1, colour: collar })
  }
  for (const x of [-1, 1]) s.tube([ring(down(0.12, 0.02), x * 0.088, 0.007, 0.011), ring(down(0.38, 0.03), x * 0.1, 0.007, 0.011), ring(down(0.62, 0.02), x * 0.063, 0.007, 0.011)], { sides: 4, steps: 2, colour: collar })
}

/** What looks out over a half door. The ground under its forefeet is nought, and it looks along z. */
export const lookingOut = (s: Skin, coat: Coat, fine: boolean, collar = '#5a3320') => neckAndHead(s, standing, coat, fine, collar)

/** A horse of 1.65 m at its withers, standing on nought and facing along z. */
export function horse(s: Skin, pose: Pose, coat: Coat, fine: boolean, { collar, rug }: { collar?: string; rug?: string } = {}) {
  const sides = fine ? 14 : 8
  const steps = fine ? 2 : 1
  const pale = (along: number, round: number) => (along > 0.1 && along < 0.72 && round > 0.62 && round < 0.88 ? coat.belly : undefined)
  s.tube([[0, 1.3, -0.91, 0.05, 0.07], [0, 1.29, -0.86, 0.17, 0.2], [0, 1.3, -0.68, 0.262, 0.29], [0, 1.3, -0.46, 0.272, 0.3], [0, 1.25, -0.18, 0.265, 0.285], [0, 1.22, 0.12, 0.282, 0.315], [0, 1.25, 0.36, 0.26, 0.355], [0, 1.27, 0.56, 0.222, 0.33], [0, 1.24, 0.74, 0.17, 0.23], [0, 1.24, 0.83, 0.06, 0.09]], { sides, steps, colour: coat.body, mark: pale })
  neckAndHead(s, pose, coat, fine, collar)
  const round = fine ? 8 : 5
  const sock = (i: number) => (i < (coat.socks ?? 0) ? '#d9d4ca' : coat.points)
  const lower = (x: number, joint: Point, low: Point, end: Point, white: string) => {
    s.tube([ring(joint, x, 0.052, 0.062, coat.points), ring(mix(joint, low, 0.3), x, 0.036, 0.046), ring(mix(joint, low, 0.68), x, 0.033, 0.042, white), ring(low, x, 0.043, 0.05), ring(mix(low, end, 0.42), x, 0.035, 0.041), ring(mix(low, end, 0.62), x, 0.048, 0.054)], { sides: round, steps: fine ? 2 : 1 })
    s.tube([ring(mix(low, end, 0.6), x, 0.05, 0.056), ring(end, x, 0.064, 0.074)], { sides: round, steps: 1, colour: '#2a2320' })
  }
  for (const [i, x] of [-0.145, 0.145].entries()) {
    const [knee, fetlock, toe] = pose.fore[i]
    const elbow: Point = [0.95, 0.5]
    s.tube([ring([1.28, 0.56], x * 0.85, 0.085, 0.2), ring([1.1, 0.54], x, 0.088, 0.165), ring(elbow, x, 0.08, 0.115), ring(mix(elbow, knee, 0.55), x, 0.062, 0.075), ring(mix(elbow, knee, 0.86), x, 0.05, 0.056, coat.points), ring(knee, x, 0.054, 0.063)], { sides: round, steps, colour: coat.body })
    lower(x, knee, fetlock, toe, sock(i + 2))
    const [hock, ankle, tip] = pose.hind[i]
    const stifle: Point = [0.98, -0.5]
    s.tube([ring([1.34, -0.6], x * 0.8, 0.13, 0.25), ring([1.14, -0.58], x, 0.125, 0.235), ring(stifle, x, 0.105, 0.17), ring(mix(stifle, hock, 0.55), x, 0.066, 0.092), ring(mix(stifle, hock, 0.86), x, 0.047, 0.07, coat.points), ring(hock, x, 0.05, 0.07)], { sides: round, steps, colour: coat.body })
    lower(x, hock, ankle, tip, sock(i))
  }
  const [middle, end] = pose.tail
  s.tube([ring([1.5, -0.8], 0, 0.035, 0.04), ring([1.44, -0.94], 0, 0.045, 0.05), ring(middle, 0, 0.065, 0.06), ring(mix(middle, end, 0.55), 0, 0.075, 0.07), ring(end, 0, 0.02, 0.025)], { sides: fine ? 8 : 5, steps, colour: coat.mane })
  if (rug) s.tube([[0, 1.28, -0.9, 0.1, 0.16], [0, 1.25, -0.84, 0.21, 0.3], [0, 1.2, -0.6, 0.3, 0.43], [0, 1.16, -0.1, 0.305, 0.41], [0, 1.18, 0.35, 0.29, 0.45], [0, 1.24, 0.62, 0.24, 0.38], [0, 1.25, 0.74, 0.19, 0.29]], { sides, steps, colour: rug })
}
