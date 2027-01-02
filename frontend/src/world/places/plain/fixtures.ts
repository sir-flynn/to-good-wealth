import type { Site } from '../../maps/site'
import type { DetailName } from '../detail'
import type { Model } from '../kit/parts'
import { chance } from '../kit/random'
import { base64 } from './level'

/** An invented place with as many of everything as is asked for, for tests: hills, and streets of houses round a hall. */
export function madeUp({ houses, corners, trees, streets, hedges = 0, sea = false }: { houses: number; corners: number; trees: number; streets: number; hedges?: number; sea?: boolean }): Site {
  const random = chance(3)
  const lines = Array.from({ length: 127 }, (_, i) => Math.sign(i - 63) * (Math.abs(i - 63) * 8 + (Math.max(0, Math.abs(i - 63) - 30) / 33) ** 3 * 9600))
  const up = (x: number, z: number) => Math.round((Math.sin(x / 900) * Math.cos(z / 700) * 12 + (sea ? -x / 40 : 0)) * 20)
  const spread = (i: number, most: number) => {
    const [far, turn] = [40 + Math.sqrt(i / most) * 1100, i * 2.39996]
    return [Math.cos(turn) * far, Math.sin(turn) * far]
  }
  const ring = (x: number, z: number, r: number, n: number) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]).flat()
  return {
    datum: 0, cx: lines, cz: lines, per: 20, h: base64(Int16Array.from(lines.flatMap((z) => lines.map((x) => up(x, z))))),
    trees: base64(Int16Array.from(Array.from({ length: trees }, (_, i) => {
      const [x, z] = spread(i, trees)
      return [x * 10, z * 10, up(x, z), 120 + random() * 300, 150 + random() * 100, 0].map(Math.round)
    }).flat())),
    buildings: Array.from({ length: houses }, (_, i) => {
      const [x, z] = i ? spread(i, houses) : [0, 0]
      return [-1, 0, i ? 8 + (i % 5) * 4 : 30, i ? 6 : 30, 0, ...ring(x, z, i ? 7 : 22, corners)]
    }),
    kinds: Array.from({ length: houses }, (_, i) => ['house', 'flats', 'offices', 'holy', 'other'][i % 5]), roofs: [],
    water: [], areas: { park: [ring(200, 200, 60, 12)] },
    hedges: Array.from({ length: hedges }, (_, i) => {
      const [x, z] = spread(i, hedges)
      return [x - 12, z + 6, x + 4, z + 8, x + 6, z + 20]
    }),
    lines: Array.from({ length: streets }, (_, i) => {
      const [x, z] = spread(i, streets)
      return [6, 0, x - 20, z, x + 20, z + 3]
    }),
    ...(sea && { sea: 0, coast: [[0, -8000, 0, 8000]] }),
  }
}

/** As much as the largest packs have: 27,000 corners of houses in Mayfair. */
export const LARGEST = madeUp({ houses: 3500, corners: 8, trees: 480, streets: 6740, hedges: 400 })

/** What a place may ask of the graphics card at each level: its triangles in all, and the megabytes of its shapes. */
export const MOST: Record<DetailName, [triangles: number, megabytes: number]> = {
  low: [120_000, 10], phone: [200_000, 10], medium: [500_000, 22], high: [824_000, 22], ultra: [824_000, 22],
}
export const bytesOf = ({ shapes, parts }: Model) => Object.values(shapes).reduce((sum, { attributes, index }) => sum + Object.values(attributes).reduce((all, { array }) => all + array.byteLength, index?.byteLength ?? 0), 0)
  + parts.reduce((sum, { crowd }) => sum + (crowd ? crowd.matrices.byteLength + (crowd.colours?.byteLength ?? 0) : 0), 0)
