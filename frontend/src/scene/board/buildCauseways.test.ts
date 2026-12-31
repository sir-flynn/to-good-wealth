import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { CAUSEWAY, DREAM_PLOTS, HOUSE_POSITION } from '../layout'
import { buildCauseways } from './buildCauseways'
import { lineThrough } from './line'
import { packCauseways, unpackCauseways } from './packedCauseways'

const LIMIT = { low: 16_000, high: 62_000 }

describe.each([['low', 'plain'], ['high', 'fine'], ['high', 'finest']] as const)('%s detail, %s surface', (detail, surface) => {
  const { stone, seam, fittings, light } = buildCauseways({ detail, surface })
  const skin = new MeshBasicMaterial({ side: DoubleSide })
  const paving = stone.map(([, geometry]) => new Mesh(geometry, skin))
  const highest = (x: number, z: number) => new Raycaster(new Vector3(x, 3, z), new Vector3(0, -1, 0)).intersectObjects(paving)[0]?.point.y ?? -1

  it('stays within its triangles', () => {
    const count = [...stone.map(([, geometry]) => geometry), seam, fittings, light].reduce((sum, { index, attributes }) => sum + (index?.count ?? attributes.position.count) / 3, 0)
    expect(count).toBeLessThan(LIMIT[detail])
  })

  it('comes from the worker whole', () => {
    const built = buildCauseways({ detail, surface })
    const { made, buffers } = packCauseways(built)
    const sent = unpackCauseways(structuredClone(made, { transfer: buffers }))
    const parts = [...sent.stone.map(([, geometry]) => geometry), sent.seam, sent.fittings, sent.light]
    expect(sent.stone.map(([finish]) => finish)).toEqual(stone.map(([finish]) => finish))
    for (const [i, before] of [...stone.map(([, geometry]) => geometry), seam, fittings, light].entries()) {
      expect(Object.keys(parts[i].attributes)).toEqual(Object.keys(before.attributes))
      for (const name in before.attributes) {
        const [now, was] = [parts[i].attributes[name], before.attributes[name]]
        expect(now.itemSize).toBe(was.itemSize)
        expect(now.array.length).toBe(was.array.length)
        expect(now.array.every((value, k) => value === was.array[k])).toBe(true)
      }
      expect(parts[i].index?.array).toEqual(before.index?.array)
      expect(parts[i].boundingSphere!.radius).toBeGreaterThan(0)
    }
  })

  it('paves every way from the board to the gate without a gap', () => {
    for (const { path } of DREAM_PLOTS) {
      const line = lineThrough(path)
      for (let along = 0; along < line.length; along += 0.83) for (const across of [-0.2, 0.2]) {
        const [x, z] = line.beside(along, across)
        expect(highest(x, z)).toBeGreaterThan(CAUSEWAY.top - 0.3)
        expect(highest(x, z)).toBeLessThan(CAUSEWAY.top + 0.01)
      }
    }
  })

  it('has steps that meet the terrace of the house', () => {
    for (const x of [2.5, 3.4, 4]) {
      expect(highest(x, HOUSE_POSITION[2] + 0.1)).toBeCloseTo(CAUSEWAY.top + 0.036)
      expect(highest(x, HOUSE_POSITION[2] + 0.5)).toBeCloseTo(CAUSEWAY.top, 1)
    }
  })

  it('stands nothing on the board', () => {
    const { min, max } = new Box3().setFromObject(new Mesh(fittings))
    expect(max.x - min.x).toBeGreaterThan(20)
    const { position } = fittings.attributes
    for (let i = 0; i < position.count; i++) expect(Math.abs(position.getX(i)) > 6 || Math.abs(position.getZ(i)) > 4.8).toBe(true)
  })
})
