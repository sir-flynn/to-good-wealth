import type { BufferGeometry } from 'three'
import type { Detail } from '../materials/solid'
import { Sculptor } from './Sculptor'
import { castShelter } from './shelter'

export interface ModelGeometry {
  solid: BufferGeometry
  glass: BufferGeometry | null
}

export type ModelBuilder = (solid: Sculptor, glass: Sculptor, detail: Detail) => void

function shape(builder: ModelBuilder, detail: Detail): ModelGeometry {
  const solid = new Sculptor()
  const glass = new Sculptor()
  builder(solid, glass, detail)
  return { solid: solid.build(), glass: glass.isEmpty ? null : glass.build() }
}

function giveShelter(model: ModelGeometry): ModelGeometry {
  model.solid.userData.shelter = castShelter(model.solid, model.glass)
  return model
}

export const buildModel = (builder: ModelBuilder, detail: Detail): ModelGeometry => giveShelter(shape(builder, detail))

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

/** Builds a large model before it is needed, and lets the page have a turn halfway. */
export async function modelBeforehand(name: string, detail: Detail, builder: ModelBuilder, pause: () => Promise<unknown>) {
  const key = `${name}-${detail}`
  if (built.has(key)) return
  const model = shape(builder, detail)
  await pause()
  built.set(key, giveShelter(model))
}
