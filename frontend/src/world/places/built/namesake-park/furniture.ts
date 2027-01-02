import type { Faces, Point, Spot } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { BAND, INK, PATHS, SOUTH } from './measures'
import { ball, here, limb, many, tube } from './parts'

/** Cast iron and oak, two metres long. Its front is where z grows. */
function bench(k: Faces, whole: boolean) {
  const IRON = '#23322c'
  for (const x of whole ? [-0.86, 0, 0.86] : [-0.86, 0.86]) {
    const bar = (line: Point[], r: number) => tube(k, 'iron', line, r, IRON, whole ? 5 : 3)
    bar([[x, 0, 0.27], [x, 0.24, 0.21], [x, 0.42, 0.25]], 0.024)
    bar([[x, 0, -0.3], [x, 0.22, -0.2], [x, 0.42, -0.2], [x, 0.62, -0.26], [x, 0.9, -0.34]], 0.024)
    bar([[x, 0.4, 0.25], [x, 0.4, -0.2]], 0.022)
    if (x && whole) bar([[x, 0.42, 0.25], [x, 0.62, 0.24], [x, 0.67, 0.14], [x, 0.66, -0.24]], 0.021)
  }
  const slat = (y: number, z: number, tip: number) => {
    const [dy, dz] = [Math.cos(tip) * 0.038, Math.sin(tip) * 0.038]
    const [oy, oz] = [-Math.sin(tip) * 0.014, Math.cos(tip) * 0.014]
    const at = (x: number, a: number, b: number): Point => [x, y + dy * a + oy * b, z + dz * a + oz * b]
    for (const b of [1, -1]) k.quad('timber', at(-b * 0.98, -1, b), at(b * 0.98, -1, b), at(b * 0.98, 1, b), at(-b * 0.98, 1, b), INK.oak)
    for (const a of [1, -1]) k.quad('timber', at(-a * 0.98, a, 1), at(a * 0.98, a, 1), at(a * 0.98, a, -1), at(-a * 0.98, a, -1), INK.oak)
  }
  for (const z of [-0.13, -0.035, 0.06, 0.155, 0.25]) slat(0.435, z, Math.PI / 2)
  for (const [y, z] of [[0.56, -0.225], [0.67, -0.255], [0.78, -0.285], [0.89, -0.315]]) slat(y, z, -0.27)
}

/** A fluted post of cast iron with a globe on it, and a bar for the lamplighter's ladder that nobody needs any more. */
function post(k: Faces, whole: boolean) {
  const sides = whole ? 12 : 6
  k.lathe('iron', 0, 0, [[0.2, -0.1], [0.2, 0.1], [0.17, 0.14], [0.13, 0.22], [0.13, 0.62], [0.16, 0.66], [0.16, 0.72], [0.085, 0.84]], INK.iron, sides)
  k.lathe('iron', 0, 0, [[0.072, 0.84], [0.05, 3.1], [0.075, 3.14], [0.075, 3.2], [0.04, 3.26], [0.05, 3.4], [0.13, 3.47], [0.14, 3.52], [0.05, 3.54]], INK.iron, sides)
  if (!whole) return
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.2832
    limb(k, 'iron', [Math.sin(a) * 0.068, 0.86, Math.cos(a) * 0.068], [Math.sin(a) * 0.048, 3.1, Math.cos(a) * 0.048], 0.012, 0.009, '#2d343a', 3)
  }
  limb(k, 'iron', [-0.34, 3.02, 0], [0.34, 3.02, 0], 0.016, 0.016, INK.iron, 5)
  for (const x of [-0.34, 0.34]) ball(k, 'iron', here, [x, 3.02, 0], [0.03, 0.03, 0.03], INK.iron, 6, 4)
  k.lathe('iron', 0, 0, [[0.07, 3.91], [0.05, 3.95], [0.02, 3.99], [0, 4.06]], INK.iron, 8)
}

/** A bin of iron hoops, with its lid. */
function bin(k: Faces) {
  k.lathe('iron', 0, 0, [[0.24, 0.05], [0.28, 0.72], [0.31, 0.74], [0.31, 0.79], [0.2, 0.8]], '#2a3d35', 14)
  k.lathe('iron', 0, 0, [[0.2, 0.8], [0.19, 0.6], [0, 0.6]], '#15191a', 14)
  for (const h of [0.2, 0.52]) k.lathe('iron', 0, 0, [[0.262, h], [0.285, h + 0.02], [0.285, h + 0.05], [0.262, h + 0.07]], '#b9944e', 14)
}

/** A spot beside a path, a share of the way along it and so far out: on its right, as it runs, for more than nought. What stands there faces the path. */
function beside(path: number, share: number, out: number): { at: Spot; turn: number } {
  const { line, wide } = PATHS[path]
  const i = Math.min(line.length - 2, Math.floor(share * (line.length - 1)))
  const [[au, av], [bu, bv]] = [line[i], line[i + 1]]
  const t = share * (line.length - 1) - i
  const long = Math.hypot(bu - au, bv - av)
  const [p, q] = [(bu - au) / long, (bv - av) / long]
  const far = Math.sign(out) * wide / 2 + out
  return { at: [au + (bu - au) * t - q * far, av + (bv - av) * t + p * far], turn: Math.atan2(q * out, -p * out) }
}

const POSTS: readonly Spot[] = [
  ...([[0, 0.2, -0.6], [0, 0.44, 0.6], [0, 0.66, -0.6], [1, 0.92, 0.6], [2, 0.5, 0.6], [3, 0.42, 0.6], [5, 0.6, -0.6], [6, 0.5, -0.6]] as const).map(([path, share, out]) => beside(path, share, out).at),
  ...[0.95, 2.35, 3.95, 4.95].map((a): Spot => [BAND.at[0] + Math.sin(a) * (BAND.round + 0.5), BAND.at[1] + Math.cos(a) * (BAND.round + 0.5)]),
]
/** Benches round the bandstand look at it, one pair looks at the swings, and the others stand by the paths. */
const BENCHES: readonly { at: Spot; turn: number; n?: number }[] = [
  ...([[1.95, 2], [2.8, 0], [3.5, 0], [4.35, 1], [5, 0]] as const).map(([a, n]) => ({ at: [BAND.at[0] + Math.sin(a) * (BAND.round - 1), BAND.at[1] + Math.cos(a) * (BAND.round - 1)] as Spot, turn: a + Math.PI, n })),
  { at: [-24.2, 35.4], turn: 2.2, n: 1 }, { at: [-25, 30.4], turn: 1.6, n: 0 },
  { ...beside(2, 0.8, 0.75), n: 0 }, { ...beside(3, 0.75, -0.75), n: 2 }, { ...beside(6, 0.3, 0.75), n: 0 },
]

export function furniture(work: Work) {
  const { at, lamps, whole } = work
  const stand = ([u, v]: Spot) => [u, at(u, v), v] as const
  many(work, 'own benches', (k) => bench(k, whole), BENCHES.map(({ at: spot, turn }) => ({ at: stand(spot), turn })))
  many(work, 'own lamp posts', (k) => post(k, whole), POSTS.map((spot, i) => ({ at: stand(spot), turn: i * 0.9 })))
  for (const [u, v] of POSTS) lamps.push({ u, v, y: at(u, v) + 3.72, round: true })
  many(work, 'garden things bollards', (k) => {
    k.lathe('iron', 0, 0, [[0.11, -0.1], [0.11, 0.1], [0.07, 0.16], [0.06, 0.74], [0.085, 0.78], [0.085, 0.84], [0.05, 0.9]], INK.iron, whole ? 9 : 6)
    ball(k, 'iron', here, [0, 0.96, 0], [0.07, 0.075, 0.07], INK.iron, whole ? 9 : 6, whole ? 6 : 4)
  }, [-1.5, 0, 1.5].map((u) => ({ at: stand([u, SOUTH + 2.6]) })), { spare: 'detail' })
  if (!whole) return
  many(work, 'garden things bins', bin, ([[3.6, 58.4], [-25.9, 33], [22.5, -4.5]] as Spot[]).map((spot) => ({ at: stand(spot) })), { spare: 'detail' })
  // a ball that somebody has left
  many(work, 'garden things ball', (k) => ball(k, 'gloss', here, [0, 0.12, 0], [0.12, 0.12, 0.12], '#c9503c', 12, 8), [{ at: stand([5.9, 47.2]) }], { spare: 'detail' })
}
export const SEATS = BENCHES.filter((each): each is { at: Spot; turn: number; n: number } => Boolean(each.n))
