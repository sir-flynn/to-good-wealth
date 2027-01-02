import { smooth } from '../../kit/noise'
import type { Country } from '../kind'
import { LAKE, TURN } from './measures'

// Rough land in the place of the true: a slope out of a lake, woods, and a long rounded wall of mountain two kilometres behind. Nothing of it is a map's.

const [c, s] = [Math.cos(TURN * Math.PI / 180), Math.sin(TURN * Math.PI / 180)]
const own = (x: number, z: number): [u: number, v: number] => [x * c - z * s, x * s + z * c]
const map = (u: number, v: number): [x: number, z: number] => [u * c + v * s, v * c - u * s]

/** The edge of the water, in bays that grow wider away from the cabin. */
const edge = (u: number) => 24 + 1.5 * Math.sin(u * 0.09) + 0.8 * Math.sin(u * 0.23 + 1) + smooth(90, 500, Math.abs(u)) * (70 * Math.sin(u / 310) + 130 * Math.sin(u / 1250 + 0.6))
/** So high over the lake it is so far inland: a steep shore that eases off, then the mountain, a saddle behind it, and higher land beyond. */
const rise = (inland: number) => 50 * (1 - Math.exp(-inland / 170)) + 630 * smooth(350, 2600, inland) - 90 * smooth(2700, 3600, inland) + 190 * smooth(4000, 9000, inland)

function height(x: number, z: number): number {
  const [u, v] = own(x, z)
  const inland = edge(u) - v
  if (inland <= 0) return LAKE
  // the crest rises and dips, higher to the south-east, and folds run down from it
  const far = smooth(300, 1900, inland)
  const crest = 1 + far * (0.1 * Math.sin(u / 620 + 0.8) + 0.06 * Math.sin(u / 270 + 2) + 0.03 * Math.sin(u / 118) + 0.4 * smooth(1800, 5200, u) * smooth(1500, 4200, inland))
  const folds = far * 34 * Math.sin(u / 190 + Math.sin(inland / 520) * 1.3) * Math.sin(Math.min(Math.PI, inland / 760))
  return LAKE + rise(inland) * crest + folds
}

/** Flathead's own shore is not here: a sheet of water to the west, with its near edge in bays. */
const shoreline = Array.from({ length: 121 }, (_, i) => {
  const t = i / 60 - 1
  const u = Math.sign(t) * Math.abs(t) ** 2.2 * 11_500
  return map(u, edge(u))
})
export const country: Country = {
  height,
  water: [{ y: LAKE, rings: [[...shoreline, map(11_500, 20_000), map(-11_500, 20_000)].flat()] }],
  colour: '#3c4a30',
}
