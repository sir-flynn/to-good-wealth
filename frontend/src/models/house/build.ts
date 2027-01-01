import type { ModelBuilder } from '../sculpt/model'
import { houseEntrance } from './entrance'
import { houseGarden } from './garden'
import { houseInterior } from './interior'
import { housePool } from './pool'
import { houseRoof } from './roof'
import { houseShell } from './shell'
import { houseTerrace } from './terrace'

/** One after the other, as each goes on from the last. */
export const HOUSE_PARTS: readonly ModelBuilder[] = [
  houseShell,
  ...[houseRoof, houseEntrance, houseInterior, housePool, houseTerrace, houseGarden].map((build): ModelBuilder => (solid, _, detail) => build(solid, detail)),
]

export const buildHouse: ModelBuilder = (...given) => HOUSE_PARTS.forEach((build) => build(...given))
