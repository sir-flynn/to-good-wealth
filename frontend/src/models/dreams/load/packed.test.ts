import { expect, it } from 'vitest'
import { buildModel } from '../../sculpt/model'
import { loadDream } from './loadDream'
import { buffersOf, pack, unpack } from './packed'

it('hands a model over whole', async () => {
  const builder = await loadDream('starbonne')
  const model = buildModel(builder, 'low')
  const sent = pack(buildModel(builder, 'low'))
  const copy = unpack(structuredClone(sent, { transfer: buffersOf(sent.solid, sent.glass) }))
  for (const part of ['solid', 'glass'] as const) {
    expect(Object.keys(copy[part]!.attributes)).toEqual(Object.keys(model[part]!.attributes))
    for (const name in model[part]!.attributes) expect(copy[part]!.attributes[name].array).toEqual(model[part]!.attributes[name].array)
    expect(copy[part]!.index!.array).toEqual(model[part]!.index!.array)
    expect(copy[part]!.boundingSphere).toEqual(model[part]!.boundingSphere)
  }
})
