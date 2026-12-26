import { fract, lerp, smoothstep } from './math'

export const FURTHEST = 1360
const RAD = Math.PI / 180

/** Points of land reaching towards the terrace: bearing and half width in degrees (0 behind the house, 90 to its right), and how near they come. */
const HEADLANDS = [[-16, 25, 520], [66, 25, 390], [118, 22, 620], [172, 34, 480], [246, 30, 560], [300, 20, 760]] as const

const hash = (x: number, z: number) => fract(Math.sin(x * 127.1 + z * 311.7) * 43758.5453)

export function noise(x: number, z: number): number {
  const i = Math.floor(x)
  const j = Math.floor(z)
  const u = smoothstep(0, 1, x - i)
  const v = smoothstep(0, 1, z - j)
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}

/** How far away the water ends on a bearing in radians; open water where it reaches FURTHEST. */
export function coastAt(bearing: number): number {
  let near = FURTHEST
  for (const [centre, half, reach] of HEADLANDS) {
    const turn = fract((bearing / RAD - centre) / 360 + 0.5) * 360 - 180
    const body = smoothstep(1, 0.15, Math.abs(turn) / half)
    near = Math.min(near, lerp(FURTHEST, reach, body ** 0.7))
  }
  // sampled round a circle, so the coast meets itself
  const [x, z] = [Math.sin(bearing), Math.cos(bearing)]
  const ragged = noise(x * 30 + 40, z * 30 + 40) * 34 + noise(x * 110 + 140, z * 110 + 140) * 9
  return Math.min(FURTHEST, near + ragged)
}

/** Ground level: a low bank, then desert climbing gently to broken hills. */
export function groundAt(bearing: number, distance: number, coast: number): number {
  const inland = distance - coast
  const depth = inland / Math.max(1, FURTHEST - coast)
  const x = Math.sin(bearing) * distance
  const z = -Math.cos(bearing) * distance
  const ridge = 1 - Math.abs(noise(x / 62 + 9, z / 62 + 9) * 2 - 1)
  const hills = (ridge * 13 + noise(x / 21, z / 21) * 4) * smoothstep(30, 240, inland)
  return smoothstep(0, 7, inland) * 1.1 + depth * 9 + hills * (0.45 + 0.75 * depth)
}
