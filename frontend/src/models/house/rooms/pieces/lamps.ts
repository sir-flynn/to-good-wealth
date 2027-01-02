import * as F from '../finishes'
import type { Setting } from '../setting'

type Light = readonly [number, number, number]
/** How warm: a candle, a bedside, a sitting room, a table, a kitchen and paper lit from inside. For something one unit away. */
export const WARM = { candle: [1, 0.42, 0.13], bed: [1, 0.5, 0.2], room: [1, 0.56, 0.26], table: [1, 0.61, 0.32], work: [1, 0.7, 0.45], moon: [1, 0.76, 0.56], desk: [0.92, 0.76, 0.42] } as const satisfies Record<string, Light>
export const times = ([r, g, b]: Light, by: number): Light => [r * by, g * by, b * by]

/** A lamp that arches from a block of stone over whatever stands before it: from x = 0 to x = reach. */
export function archLamp(r: Setting, reach: number, height: number): void {
  r.box([-0.16, 0.16], [0, 0.12], [-0.16, 0.16], F.slabStone, { bevel: 0.015 })
  r.tube([[0, 0.1, 0, 0.012], [0, 1.1, 0, 0.012], [0.14, 1.75, 0, 0.011], [reach * 0.45, height, 0, 0.01], [reach * 0.85, height - 0.1, 0, 0.009], [reach, height - 0.35, 0, 0.009]], 22, 5, F.bronze)
  r.turned([reach, height - 0.6, 0], [[0.23, 0], [0.215, 0.09], [0.15, 0.19], [0.05, 0.25], [0, 0.255]], F.bronze, 20)
  r.turned([reach, height - 0.595, 0], [[0, 0.02], [0.12, 0.015], [0.2, 0.005]], F.shadeLit, 16)
  r.lamp([reach, height - 0.62, 0], times(WARM.room, 0.34), { down: 0.75, size: 0.1 })
  r.lamp([reach, height - 0.9, 0], times(WARM.room, 0.05), { size: 0.2 })
}

/** A lamp of linen on a turned foot. */
export function tableLamp(r: Setting, scale = 1, light = times(WARM.bed, 0.1)): void {
  const k = scale
  r.turned([0, 0, 0], [[0.06 * k, 0], [0.065 * k, 0.02 * k], [0.03 * k, 0.05 * k], [0.055 * k, 0.13 * k], [0.02 * k, 0.2 * k], [0.008, 0.26 * k]], F.clay, 14)
  r.turned([0, 0.22 * k, 0], [[0.135 * k, 0], [0.1 * k, 0.17 * k]], F.shadeLit, 18)
  r.turned([0, 0.225 * k, 0], [[0.095 * k, 0.16 * k], [0.13 * k, 0]], F.bulb, 12)
  r.lamp([0, 0.3 * k, 0], light, { size: 0.1 })
}

/** A small bronze bell on a cord from the ceiling, `drop` metres long. */
export function pendant(r: Setting, drop: number, light: Light, width = 0.17): void {
  r.rod([0, 0, 0], [0, -drop + 0.16, 0], 0.005, F.bronze, 3)
  r.turned([0, -drop, 0], [[width, 0], [width * 0.92, 0.05], [width * 0.45, 0.13], [0.03, 0.17], [0, 0.175]], F.bronze, 20)
  r.turned([0, -drop + 0.006, 0], [[0, 0.03], [width * 0.5, 0.025], [width * 0.88, 0.004]], F.bulb, 14)
  r.lamp([0, -drop - 0.02, 0], light, { down: 0.8, size: 0.09 })
  r.lamp([0, -drop - 0.35, 0], times(light, 0.16), { size: 0.2 })
}

/** Small lamps let into a ceiling, in metres from its middle. */
export function downlights(r: Setting, places: readonly (readonly [number, number])[], light: Light): void {
  for (const [x, z] of places) {
    if (r.soft) r.drum([x, -0.012, z], 0.045, 0.045, 0.01, F.bulb, 10)
    r.lamp([x, -0.03, z], light, { down: 0.95, size: 0.05 })
  }
}
