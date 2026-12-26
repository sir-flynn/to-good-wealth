import type { ModelBuilder } from '../sculpt/model'
import { houseEntrance } from './entrance'
import { houseGarden } from './garden'
import { houseInterior } from './interior'
import { housePool } from './pool'
import { houseRoof } from './roof'
import { houseShell } from './shell'
import { houseTerrace } from './terrace'

export const buildHouse: ModelBuilder = (solid, glass, detail) => {
  houseShell(solid, glass, detail)
  houseRoof(solid, detail)
  houseEntrance(solid, detail)
  houseInterior(solid, detail)
  housePool(solid, detail)
  houseTerrace(solid, detail)
  houseGarden(solid, detail)
}
