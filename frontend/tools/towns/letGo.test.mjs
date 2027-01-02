import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { expect, it } from 'vitest'
import { describeTown } from '../../src/scene/town/describe'
import { FAR } from '../../src/scene/town/draw/detail'
import { drawTown } from '../../src/scene/town/draw/town'
import { handOver } from '../../src/scene/town/draw/upload'
import { fetchAll } from '../../src/scene/town/fetched'
import { fullTown } from '../../src/scene/town/fixtures'
import { planNamed } from '../../src/scene/town/plans'

/** Takes everything and remembers nothing. */
const gl = new Proxy({}, { get: () => () => ({}) })
const renderer = { getContext: () => gl, state: { pixelStorei() {} }, copyTextureToTexture() {} }

it('keeps none of a town on the page once it is on the graphics card, though it still stands', async () => {
  setFlagsFromString('--expose-gc')
  const collect = runInNewContext('gc')
  await fetchAll()
  const plan = await planNamed('canal-1')
  const numbers = []
  const standing = (() => {
    const { mesh, heights, paints, triangles } = drawTown(describeTown(1, 'canal', fullTown(1)), plan, '#C9704F', FAR.low)
    numbers.push(...[mesh.position, mesh.index, heights.data, paints.data].map((array) => new WeakRef(array)))
    const handed = handOver(renderer, { mesh, heights, paints, triangles })
    while (!handed.step());
    return handed
  })()
  for (let i = 0; i < 20 && numbers.some((each) => each.deref()); i++) { // what the engine itself still held in one turn it may let go in the next
    await new Promise((resolve) => setTimeout(resolve))
    collect()
  }
  expect(numbers.map((each) => each.deref() === undefined)).toEqual([true, true, true, true])
  expect(standing.step()).toBe(true)
}, 20_000)
