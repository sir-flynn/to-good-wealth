import { expect, it } from 'vitest'
import { type Circumstances, mayFetchWorld } from './allowed'

const usual: Circumstances = { there: true, reducedMotion: false, savesData: false, noCard: false }

it('fetches the world for most people', () => expect(mayFetchWorld(usual)).toBe(true))

it.each<[string, Partial<Circumstances>]>([
  ['there are no maps', { there: false }], ['nothing may move', { reducedMotion: true }],
  ['the connection is to be spared', { savesData: true }], ['there is no graphics card', { noCard: true }],
])('fetches nothing when %s', (_, change) => expect(mayFetchWorld({ ...usual, ...change })).toBe(false))
