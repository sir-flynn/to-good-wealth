import { Kit } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import { behind, newWing } from './behind'
import { chimneys } from './chimneys'
import { gardenFront } from './gardenFront'
import { lowWings } from './lowWings'
import { DECK, EAVE, HIGH } from './measures'
import { orangery } from './orangery'
import { courtyard, eastFront, entranceFront, westEnd, westSide } from './otherFronts'
import { porch } from './porch'
import { mansard } from './roofs'
import { rotunda } from './rotunda'
import { stairTowers, tower } from './tower'

/**
 * The hotel itself. Which windows are lit follows from the order they are made in, so nothing here may change places.
 * Without `fine` the small blocks under the eaves, the sills and the chimney pots are left out.
 */
export function buildHouse(fine: boolean) {
  const k = new Kit(chance(1924))
  k.fine = fine
  for (const make of [gardenFront, entranceFront, westEnd, westSide, eastFront, courtyard]) make(k)
  k.group = 'stone'
  k.cornice(HIGH, EAVE, { skip: [0, 1, 2, 3, 4, 5, 6] }) // nobody sees the small blocks on the sides of the court
  mansard(k, HIGH, EAVE, DECK, 3.35)
  for (const make of [tower, porch, rotunda, orangery, lowWings, stairTowers, chimneys, behind, newWing]) make(k)
  return k.raise()
}
