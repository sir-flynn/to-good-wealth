import { expect, it } from 'vitest'
import dreams from '../../../../../backend/internal/game/content/dreams.json'
import { DREAM_IDS } from '../../../net/protocol'
import { loadDream } from './loadDream'

const PICTURES = Object.keys(import.meta.glob('../../../../public/dreams/*.webp')).map((path) => path.split('/').at(-1))

it('knows the same dreams as the server', () => {
  expect(DREAM_IDS.toSorted()).toEqual(dreams.map(({ id }) => id).toSorted())
})

it.each(DREAM_IDS)('has a sculpture and a lobby picture for %s', async (dreamId) => {
  expect(await loadDream(dreamId)).toBeTypeOf('function')
  expect(PICTURES).toContain(`${dreamId}.webp`)
})
