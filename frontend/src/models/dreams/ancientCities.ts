import { Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { palm } from '../kit/plants/garden'
import { seeded } from '../sculpt/random'
import { bushPlane } from './ancientCities/bushPlane'
import { brick, brickPale, dryGrass, earth, gilded, scrub, whitewash } from './ancientCities/finishes'
import { bell, terracedStupa } from './ancientCities/stupa'
import { smallTemple, sulamani } from './ancientCities/temple'
import { ground } from '../kit/ground/ground'
import { silhouette } from '../kit/people/silhouette'
import { place } from '../kit/placing/place'
import { placed } from '../kit/placing/placed'
import { lumpyFoliage } from '../kit/plants/lumpy'
import { turned } from '../kit/turned/crisp'
import { signedNoise } from '../sculpt/noise'

const GROUND = 0.09
const STRIP = { x: [-0.28, 1.44], z: [0.86, 1.3] } as const

const STUPAS: [x: number, z: number, radius: number][] = [[-1.22, -1.2, 0.09], [-1.25, -0.72, 0.065], [1.24, -0.62, 0.075], [-1.24, 0.12, 0.06], [0.92, 0.42, 0.055], [-0.34, 0.62, 0.045]]
const SHRUBS: [x: number, z: number, size: number][] = [
  [-1.0, -0.98, 0.13], [-1.3, -0.42, 0.12], [-1.02, -0.1, 0.1], [1.0, -0.4, 0.11], [1.32, -0.2, 0.13], [0.86, -1.28, 0.1], [1.34, 0.42, 0.1], [0.62, 0.56, 0.08],
  [-0.22, 0.42, 0.06], [-1.32, 1.3, 0.09], [-0.45, 1.33, 0.08], [-0.95, 0.28, 0.08], [-0.05, 0.68, 0.055], [-1.36, -1.36, 0.08], [1.34, 0.7, 0.07],
]

/** Bagan: the Sulamani among smaller temples and stupas on a dry plain, and the small plane that brought you. */
export const buildAncientCities: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(1183)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.42, 1.42], [0.06, GROUND - 0.012], [-1.42, 1.42], earth)
  const cells = high ? 26 : 13
  ground(solid, [-1.42, 1.42], [-1.42, 1.42], [cells, cells], (x, z) => GROUND - 0.004 + 0.007 * signedNoise(x * 3, z * 3), (x, _y, z) => {
    const wild = signedNoise(x * 2.2, z * 2.2, 5)
    return wild > 0.12 ? scrub : wild > -0.25 ? dryGrass : earth
  })

  placed(solid, place(0, GROUND, -0.55), (s) => sulamani(s, high))
  placed(solid, place(-0.92, GROUND, 0.82), (s) => terracedStupa(s, 0.36, high, whitewash, whitewash))
  placed(solid, place(1.1, GROUND, 0.12, -0.35, 1.05), (s) => smallTemple(s, high))
  placed(solid, place(1.12, GROUND, -1.05, 0.5, 0.95), (s) => smallTemple(s, high))
  STUPAS.forEach(([x, z, radius], i) => bell(solid, radius, GROUND - 0.01, high ? 12 : 7, i % 2 ? brickPale : brick, place(x, 0, z)))

  // the airstrip, its edges marked with lamps
  box(solid, STRIP.x, [0.07, GROUND + 0.008], STRIP.z, P.sandstone)
  for (let i = 0; i < 7; i++) {
    const x = STRIP.x[0] + 0.06 + i * 0.265
    for (const z of [STRIP.z[0] - 0.02, STRIP.z[1] + 0.02]) box(solid, [x - 0.008, x + 0.008], [GROUND - 0.01, GROUND + 0.022], [z - 0.008, z + 0.008], P.bulb)
  }
  placed(solid, place(0.68, GROUND + 0.006, 1.08, -1.15, 1.12), (s) => bushPlane(s, high))

  // the path to the great porch, oil lamps along it, and a patient guide with a paper parasol
  for (let i = 0; i < 7; i++) {
    box(solid, [-0.055, 0.055], [GROUND - 0.012, GROUND + 0.008], [0.34 + i * 0.075, 0.4 + i * 0.075], P.litPaving, { matrix: place(i * 0.008, 0, 0) })
    for (const x of [-0.085, 0.085]) if (i % 2 === 0) turned(solid, [[0.012, GROUND - 0.01], [0.009, GROUND + 0.018], [0, GROUND + 0.034]], 5, P.bulb, { matrix: place(x, 0, 0.37 + i * 0.075) })
  }
  silhouette(solid, new Vector3(0.13, GROUND, 0.8), 0.12, P.upholstery)
  silhouette(solid, new Vector3(0.22, GROUND, 0.76), 0.115, P.linen)
  silhouette(solid, new Vector3(0.24, GROUND, 0.84), 0.12, P.plaster)
  box(solid, [0.106, 0.109], [GROUND + 0.05, GROUND + 0.15], [0.8, 0.803], P.timberDark)
  turned(solid, [[0.058, GROUND + 0.138], [0.03, GROUND + 0.155], [0, GROUND + 0.163]], high ? 12 : 8, gilded, { matrix: place(0.1075, 0, 0.8015) })

  for (const [x, z, size] of high ? SHRUBS : SHRUBS.slice(0, 10)) {
    lumpyFoliage(solid, new Vector3(x, GROUND + size * 0.35, z), new Vector3(size, size * 0.8, size), false, high ? 80 : 12, signedNoise(x * 9, z * 9) > 0 ? P.palmLeaf : P.oliveLeaf, random, size * 0.55)
  }
  const toddy: [number, number, number][] = [[-1.02, -1.28, 0.6], [-0.86, 0.02, 0.5], [1.3, -0.72, 0.62], [0.72, 0.36, 0.44]]
  for (const [x, z, height] of high ? toddy : toddy.slice(0, 2)) palm(solid, new Vector3(x, GROUND, z), height, 'low', random)
}
