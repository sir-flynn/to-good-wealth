import { DataTexture, Mesh } from 'three'
import { geometryOf } from './handOver'
import { townMaterial } from './material'
import type { Detail } from './town'

export type Spare = Pick<Detail, 'heights' | 'steps'>

/** Nothing at all, in the shape of a town. three makes another shader for a shape without normals, so one that is simply empty would not do. */
export const spareShape = () => geometryOf({ position: new Int16Array(), normal: new Int8Array(), ink: new Uint8Array(), uv: new Int16Array(), info: new Int16Array(), index: new Uint16Array() })

/** Never on the card: only its size counts. */
export const spareMap = ({ heights }: Spare) => new DataTexture(null, heights, heights)

/** One of each thing that a town is painted with, never to be seen. */
export function spareTowns(details: readonly Spare[]) {
  const shape = spareShape()
  const meshes = details.flatMap((detail) => {
    const map = spareMap(detail)
    const { material, first } = townMaterial({ map, paint: map, steps: detail.steps })
    return [new Mesh(shape, material), new Mesh(shape, first)]
  })
  return { meshes, dispose() { for (const { material } of meshes) material.dispose() } }
}
