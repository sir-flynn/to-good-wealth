import type { BufferGeometry } from 'three'
import type { Detail } from '../materials/solid'
import { Sculptor } from './Sculptor'
import { castShelter, castShelterSlowly } from './shelter'

export interface ModelGeometry {
  solid: BufferGeometry
  glass: BufferGeometry | null
}

export type ModelBuilder = (solid: Sculptor, glass: Sculptor, detail: Detail) => void

const finished = (solid: Sculptor, glass: Sculptor): ModelGeometry => ({ solid: solid.build(), glass: glass.isEmpty ? null : glass.build() })

export function buildModel(builder: ModelBuilder, detail: Detail): ModelGeometry {
  const [solid, glass] = [new Sculptor(), new Sculptor()]
  builder(solid, glass, detail)
  const model = finished(solid, glass)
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

/** Builds a large model before it is needed, part by part, and lets the page have its turns meanwhile. */
export async function modelBeforehand(name: string, detail: Detail, parts: readonly ModelBuilder[], pause: () => Promise<unknown>) {
  const key = `${name}-${detail}`
  if (built.has(key)) return
  const [solid, glass] = [new Sculptor(), new Sculptor()]
  for (const build of parts) {
    build(solid, glass, detail)
    await pause()
  }
  const model = finished(solid, glass)
  await pause()
  model.solid.userData.shelter = await castShelterSlowly(model.solid, model.glass, pause)
  if (!built.has(key)) built.set(key, model) // somebody may not have waited
}
