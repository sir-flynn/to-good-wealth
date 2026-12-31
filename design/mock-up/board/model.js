import { Group, Mesh } from 'three'
import { glassFor } from '@game/models/materials/glass'
import { createSolidMaterial } from '@game/models/materials/solid'
import { buildModel } from '@game/models/sculpt/model'

/** Lets the page draw a frame between two heavy pieces of sculpting. */
export const breathe = () => new Promise(resolve => setTimeout(resolve))

/** A sculpture in the game's own material. `lamps` 0 to 1 may be changed later through `userData.lamps.value`. */
export function sculpted({ solid, glass }, { grain = 3, lamps = 1, shadow = true } = {}) {
  const group = new Group()
  const finish = createSolidMaterial('high', 'fine', grain)
  finish.lamps.value = lamps
  finish.shelter(solid)
  const body = new Mesh(solid, finish.material)
  body.castShadow = body.receiveShadow = shadow
  group.add(body)
  if (glass) group.add(new Mesh(glass, glassFor('fine')))
  group.userData.lamps = finish.lamps
  return group
}

const kept = new Map()
/** Builds a game sculpture once and keeps its geometry. */
export function geometryOf(name, builder, detail = 'high') {
  const key = `${name} ${detail}`
  if (!kept.has(key)) kept.set(key, buildModel(builder, detail))
  return kept.get(key)
}

/** The plain look of a sculptor's work that needs no rain or glass. */
export const fromSculptor = (sculptor, options) => sculpted({ solid: sculptor.build(), glass: null }, options)
