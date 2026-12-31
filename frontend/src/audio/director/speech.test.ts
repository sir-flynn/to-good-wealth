import { describe, expect, it } from 'vitest'
import type { Card, GameState, Player } from '../../net/protocol'
import type { Change } from './cue'
import { momentOf } from './events'
import { card, change, game, player } from './fixtures'
import { courseOf, phrasesFor, speechIn } from './speech'

const founded = { name: 'Founded a good cause' }
const offer = (patch: Partial<Card> = {}) => card({ kind: 'giving', cost: 200_000, ...patch })
const table = (giver: Partial<Player>, more: Partial<GameState> = {}) =>
  game({ phase: 'card', card: offer(), players: [player('me', { ring: 'outer', pos: 14, ...giver }), player('bea', { ring: 'outer' })], ...more })
const gives = (giver: Partial<Player> = {}, more: Partial<GameState> = {}, patch: Partial<Change> = {}) =>
  change(table({}), table(giver, { card: offer({ taken: true }), ...more }), patch)
const ids = (c: Change) => momentOf(c).cues.map(({ id }) => id)

describe('how long a speech is', () => {
  it('has a phrase more each time the gift doubles, within reason', () => {
    expect([0, 50_000, 99_999, 100_000, 200_000, 400_000, 800_000, 90_000_000].map(phrasesFor)).toEqual([2, 2, 2, 3, 4, 5, 6, 6])
  })

  it('is over in nine seconds at most, with the applause after the last phrase', () => {
    for (const phrases of [2, 3, 4, 5, 6]) {
      const { starts, applause, ends } = courseOf(phrases)
      expect(starts).toHaveLength(phrases)
      expect(applause).toBeGreaterThan(starts[phrases - 1] + 1)
      expect(ends).toBeLessThan(9.1)
    }
  })
})

describe('when there is one', () => {
  it('follows every gift in The Good Life, whoever makes it and whether or not it brings a stamp', () => {
    expect(speechIn(gives())).toMatchObject({ giver: { id: 'me' }, phrases: 4, begins: 0 })
    expect(speechIn(gives({ bot: true, connected: false }, {}, { myId: 'bea' }))).toMatchObject({ giver: { id: 'me' }, begins: 0 })
    expect(speechIn(gives({}, {}, { myId: null }))).not.toBeNull()
  })

  it('lets a new stamp come first', () => {
    expect(speechIn(gives({ stamps: [founded] }))!.begins).toBeGreaterThan(1000)
    expect(speechIn(gives({ stamps: [founded] }, {}, { myId: 'bea' }))!.begins).toBeGreaterThan(400)
  })

  it('has none for an offer, for a gift in The Grind, or for the same gift again', () => {
    expect(speechIn(change(game(), table({})))).toBeNull()
    expect(speechIn(gives({ ring: 'inner' }))).toBeNull()
    const given = gives().after
    expect(speechIn(change(given, { ...given }))).toBeNull()
    expect(speechIn(change(given, table({}, { card: null, turnId: 'bea' })))).toBeNull()
  })

  it('has one where a slow connection never showed the offer', () => expect(speechIn(change(game(), gives().after))).not.toBeNull())

  it('has none once the game is over or the giver has left', () => {
    expect(speechIn(gives({}, { phase: 'over' }))).toBeNull()
    expect(speechIn(gives({}, { players: [player('bea')] }))).toBeNull()
  })
})

describe('what is heard of it', () => {
  it('leaves the words to the stage, and gives the giver music with the applause', () => {
    const { cues } = momentOf(gives())
    expect(cues.map(({ id }) => id).sort()).toEqual(['boost', 'giving', 'sting-giving'])
    expect(cues.find(({ id }) => id === 'sting-giving')!.at).toBeCloseTo(courseOf(4).applause * 1000)
    expect(ids(gives({}, {}, { myId: 'bea' }))).toEqual(['giving'])
  })

  it('still stamps the passport, once', () => {
    expect(ids(gives({ stamps: [founded] })).filter((id) => id === 'stamp')).toHaveLength(1)
    expect(ids(gives({ stamps: [founded] }, {}, { myId: 'bea' }))).toEqual(['stamp', 'giving'])
  })

  it('is heard from here in full with reduced motion, as the picture is still', () => {
    const { cues } = momentOf(gives({}, {}, { calm: true, myId: 'bea' }))
    const words = cues.filter(({ id }) => id.startsWith('speech'))
    expect(words.map(({ id }) => id)).toEqual(['speech', 'speech', 'speech', 'speech-close'])
    expect(cues.find(({ id }) => id === 'win-applause')!.at).toBeGreaterThan(words[3].at + 1000)
  })

  it('sounds as it always has in The Grind', () => {
    expect(ids(gives({ ring: 'inner', stamps: [{ name: 'Gave back' }] })).sort()).toEqual(['boost', 'giving', 'stamp', 'sting-giving'])
  })
})
