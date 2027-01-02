import type { Site } from '../../maps/site'
import { base64 } from '../plain/level'
import type { Country } from './kind'

/** Metres to an edge of each of the three maps that stand in for the true ones, the widest first. */
export const HALVES = [50_000, 12_500, 3_125] as const
const DEEP = 2

/** The height of the stand-in at a spot, its sea floor where the levelling of a place looks for it. */
export const heightOf = ({ height = () => 0, sea }: Country) => (x: number, z: number) => {
  const y = height(x, z)
  return sea && y < sea.y + 0.3 ? sea.y - DEEP : y
}

/** Land that stands in for a place's pack, made from what its country.ts says: for the studio and the tests, never for a player. Nobody can take it for a map. */
export function standIn(country: Country = {}): Site {
  const { sea, houses = [], streets = [], areas = {}, invented } = country
  const [trees, water] = [[...country.trees ?? [], ...invented?.trees ?? []], [...country.water ?? [], ...invented?.water ?? []]]
  const steps = Array.from({ length: 21 }, (_, i) => i * 9)
  for (let step = 10; steps[steps.length - 1] < HALVES[1] * 0.8; step *= 1.11) steps.push(steps[steps.length - 1] + step)
  const lines = [...steps.slice(1).reverse().map((at) => -at), ...steps]
  const height = heightOf(country)
  const most = lines.reduce((top, z) => lines.reduce((all, x) => Math.max(all, Math.abs(height(x, z))), top), 1)
  const per = Math.min(20, Math.floor(32_000 / most))
  return {
    datum: 0, cx: lines, cz: lines, per, h: base64(Int16Array.from(lines.flatMap((z) => lines.map((x) => Math.round(height(x, z) * per))))),
    trees: base64(Int16Array.from(trees.flatMap(([x, z, high, wide]) => [x * 10, z * 10, height(x, z) * 20, high * 20, wide * 50, 0].map(Math.round)))),
    buildings: houses.map(([x, z, wide, deep, high]) => {
      const [w, d, y] = [wide / 2, deep / 2, height(x, z)]
      return [y - 0.5, y, high, high * 0.75, 0, x - w, z - d, x + w, z - d, x + w, z + d, x - w, z + d]
    }),
    kinds: houses.map(([, , wide, deep, high]) => (high > 14 ? 'offices' : wide * deep > 260 ? 'flats' : 'house')), roofs: houses.map(() => ''),
    water, areas, lines: streets.map(([wide, ...line]) => [wide, 0, ...line]), hedges: [],
    ...(sea && { sea: sea.y, coast: [[...sea.edge]] }),
  }
}
