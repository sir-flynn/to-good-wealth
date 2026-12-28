import type { BufferGeometry } from 'three'
import type { Detail } from '../materials/solid'
import { Sculptor } from './Sculptor'
import { castShelter } from './shelter'

export interface ModelGeometry {
  solid: BufferGeometry
  glass: BufferGeometry | null
}

export type ModelBuilder = (solid: Sculptor, glass: Sculptor, detail: Detail) => void

export function buildModel(builder: ModelBuilder, detail: Detail): ModelGeometry {
  const solid = new Sculptor()
  const glass = new Sculptor()
  builder(solid, glass, detail)
  const model = { solid: solid.build(), glass: glass.isEmpty ? null : glass.build() }
  model.solid.userData.shelter = castShelter(model.solid, model.glass)
  return model
}

const built = new Map<string, ModelGeometry>()

/** Builds a model the first time it is needed and keeps it, so remounting costs nothing. */
export function modelGeometry(name: string, detail: Detail, builder: ModelBuilder): ModelGeometry {
  const key = `${name}-${detail}`
  let model = built.get(key)
  if (!model) {
    model = buildModel(builder, detail)
    built.set(key, model)
  }
  return model
}
