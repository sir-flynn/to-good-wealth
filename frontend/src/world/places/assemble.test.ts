import { Color, type Material, type Mesh, MeshStandardMaterial, Texture } from 'three'
import { expect, it } from 'vitest'
import { DETAILS } from './detail'
import { assemble } from './assemble'
import type { Finishes } from './kit/finishes'
import { loose, under } from './kit/finishes/patch'
import { type Model } from './kit/parts'
import { shapeOf, values } from './kit/shape'
import { createDome } from './light/dome'

const finishes: Record<string, Material> = {
  earth: new MeshStandardMaterial(), leaves: new MeshStandardMaterial({ alphaTest: 0.5, map: new Texture() }), reeds: loose(new MeshStandardMaterial()), sand: under(new MeshStandardMaterial()), stone: new MeshStandardMaterial({ color: new Color('#aaaaaa') }),
  pane: new MeshStandardMaterial({ transparent: true, depthWrite: false }), track: new MeshStandardMaterial({ depthWrite: false }),
}

it('draws what is built first, then what has holes in it, then the ground, and the sky last', () => {
  const shape = shapeOf({ position: values([0, 0, 0, 1, 0, 0, 0, 1, 0], 3) })
  const names = Object.keys(finishes).filter((name) => name !== 'track')
  const modelOf = (names: string[]): Model => ({ shapes: { one: shape }, parts: names.map((finish) => ({ name: finish, frame: 'map', finish, shape: 'one', ball: shape.ball })) })
  const { meshes, thin } = assemble(modelOf(names), { of: (name: string) => finishes[name] } as Finishes, 0)
  const sky: Mesh = createDome(1).hang()
  sky.name = 'sky'
  const solid = [...meshes, sky].filter(({ material }) => !(material as Material).transparent)
  const inTurn = solid.sort((a, b) => a.renderOrder - b.renderOrder || names.indexOf(a.name) - names.indexOf(b.name)).map(({ name }) => name)
  expect(inTurn).toEqual(['stone', 'leaves', 'reeds', 'earth', 'sand', 'sky'])
  expect(meshes.find(({ name }) => name === 'pane')!.renderOrder).toBe(0) // what is seen through goes by how far off it is
  // what is laid on the ground without any depth has to stay under whatever is built after it
  const laid = assemble(modelOf(Object.keys(finishes)), { of: (name: string) => finishes[name] } as Finishes, 0)
  expect(laid.meshes.every(({ renderOrder }) => renderOrder === 0)).toBe(true)
  thin(100, 1, DETAILS.low)
  expect(meshes.every(({ visible }) => visible)).toBe(true)
})
