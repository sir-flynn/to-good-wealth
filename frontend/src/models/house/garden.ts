import { Vector3 } from 'three'
import type { Detail } from '../materials/solid'
import { boulder } from '../sculpt/organic'
import * as P from '../sculpt/palette'
import { barrelCactus, grassTuft, olive, palm, rosette } from '../kit/plants/garden'
import { seeded } from '../sculpt/random'
import type { Sculptor } from '../sculpt/Sculptor'
import { gravel } from './finishes'
import { boxes, TERRACE } from './kit'

type Spot = readonly [x: number, z: number, size: number]

const PALMS: Spot[] = [[6.3, -1.45, 2.5], [5.95, -4.8, 3.5], [-6.32, -4.5, 3.1]]
const AGAVES: Spot[] = [[5.95, -0.5, 0.34], [6.3, -0.95, 0.24], [6.32, -2.5, 0.3], [-6.38, -2.1, 0.26], [-6.36, -1.0, 0.24]]
const BARRELS: Spot[] = [[5.72, -0.28, 0.09], [6.2, -0.24, 0.12], [6.02, -0.92, 0.08], [-6.4, -1.4, 0.09]]
const GRASSES: Spot[] = [[6.42, -0.55, 0.3], [6.35, -3.3, 0.36], [6.15, -3.9, 0.3], [-6.42, -2.6, 0.3], [-6.35, -0.62, 0.24], [5.7, -0.85, 0.24]]
const SHADED_GRASSES = [-5.2, -4.75, -4.3, -3.85, -3.4]
const BOULDERS: Spot[] = [[6.35, -2.05, 0.15], [5.62, -0.58, 0.1], [6.44, -0.2, 0.09], [-6.4, -3.9, 0.15], [-6.45, -1.75, 0.08]]

/** Dry planting in gravel beds at both ends of the terrace, as a desert garden is made. */
export function houseGarden(solid: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, 0)
  const random = seeded(7)
  const on = (x: number, z: number, y = TERRACE + 0.012) => new Vector3(x, y, z)

  put([5.55, 6.54], [TERRACE, TERRACE + 0.014], [-1.02, -0.06], gravel)
  put([5.8, 6.54], [TERRACE, TERRACE + 0.014], [-4.94, -1.02], gravel)
  put([-6.55, -6.24], [TERRACE, TERRACE + 0.014], [-4.94, -0.36], gravel)

  for (const [x, z, height] of PALMS) palm(solid, on(x, z, 0.3), height, detail, random)
  olive(solid, on(-6.2, -3.2), 1.15, high ? 260 : 50, random)
  for (const [x, z, size] of AGAVES) rosette(solid, on(x, z), size, high ? 26 : 12)
  for (const [x, z, size] of BARRELS) barrelCactus(solid, on(x, z), size, detail)
  for (const [x, z, height] of GRASSES) grassTuft(solid, on(x, z), height, high ? 22 : 6, random)
  for (const x of SHADED_GRASSES) grassTuft(solid, on(x, -4.48, TERRACE + 0.16), 0.26, high ? 14 : 4, random)
  for (const [x, z, size] of BOULDERS) boulder(solid, on(x, z, TERRACE + size * 0.35), new Vector3(size * 1.2, size * 0.8, size), high ? 1 : 0, P.sandstone, random)
}
