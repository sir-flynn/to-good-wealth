import { expect, it } from 'vitest'
import { type Circumstances, mayFetchWorld, wayFor } from './allowed'

const usual: Circumstances = { there: true, reducedMotion: false, savesData: false, noCard: false }

it('fetches the world for most people', () => expect(mayFetchWorld(usual)).toBe(true))

it.each<[string, Partial<Circumstances>]>([
  ['there are no maps', { there: false }], ['nothing may move', { reducedMotion: true }],
  ['the connection is to be spared', { savesData: true }], ['there is no graphics card', { noCard: true }],
  ['the player has refused', { refused: true }],
])('fetches nothing when %s', (_, change) => expect(mayFetchWorld({ ...usual, ...change })).toBe(false))

const best = { there: true, reducedMotion: false, savesData: false, software: false, slowly: false, lost: false }

it.each<[string, Partial<typeof best> & { refused?: boolean }, ReturnType<typeof wayFor>]>([
  ['flies for most people', {}, 'fly'],
  ['shows stills to whoever wants no movement', { reducedMotion: true, slowly: true }, 'still'],
  ['shows stills where the connection is to be spared', { savesData: true }, 'still'],
  ['shows stills once the graphics card has given up', { lost: true }, 'still'],
  ['asks first where the processor draws', { software: true }, 'ask'],
  ['flies there once they have said yes', { software: true, slowly: true }, 'fly'],
  ['has nothing without maps', { there: false, reducedMotion: true }, 'none'],
  ['has nothing for whoever refused it', { refused: true, reducedMotion: true }, 'none'],
])('%s', (_, change, way) => expect(wayFor({ ...best, ...change })).toBe(way))
