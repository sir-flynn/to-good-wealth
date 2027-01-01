import { expect, it } from 'vitest'
import { money } from '../net/money'
import type { GameState } from '../net/protocol'
import { rollMs } from '../scene/timing'
import { momentOf, YOU } from './moments'
import { type Beat, SCENES } from './script'

const everyBeat = (beats: Beat[]): Beat[] => beats.flatMap((beat) => [beat, ...Object.values(beat.ask?.answers ?? {}).flatMap(everyBeat)])
const ALL = SCENES.flatMap(everyBeat)
const LINES = [...new Set(ALL.flatMap(({ words, meanwhile }) => [words, meanwhile ?? words]))]
const you = (state: GameState) => state.players.find(({ id }) => id === YOU)!

it.each(LINES)('says "%s" plainly', (line) => {
  expect(line).not.toMatch(/[!\u2013\u2014]/)
  expect(line).not.toMatch(/cashflow|rat race|fast track|doodad|rich dad|aqua/i)
  expect(line.length).toBeLessThanOrEqual(52)
})

it('lasts about a minute and a quarter at most when left alone', () => {
  let last: GameState | null = null
  const play = (beats: Beat[]): number => beats.reduce((sum, { show, ms, cut, ask }) => {
    const state = momentOf(show)
    const roll = !cut && state.lastRoll && state.lastRoll.seq !== last?.lastRoll?.seq ? rollMs(state.lastRoll) : 0
    last = state
    return sum + roll + ms + (ask ? play(ask.answers[ask.idle]) : 0)
  }, 0)
  const seconds = SCENES.reduce((sum, scene) => sum + play(scene), 0) / 1000
  expect(seconds).toBeGreaterThan(45)
  expect(seconds).toBeLessThan(77)
})

it('quotes only figures that are true of the board at that moment', () => {
  const said = (start: string) => {
    const beat = ALL.find(({ words }) => words.startsWith(start))!
    return { words: beat.words, state: momentOf(beat.show) }
  }
  const timeshare = said('You own February')
  expect(timeshare.words).toContain(money(-timeshare.state.card!.cashflow!))
  for (const start of ['Well spotted', 'Similar ones']) expect(said(start).words).toContain(money(momentOf('timeshare').card!.worth!))
  expect(said('Have your').words).toContain(money(momentOf('timeshare').card!.cost!))
  const trailer = said('£420')
  expect(you(trailer.state).finances.passive).toBe(420)
  const bell = said('£60,000')
  expect(you(bell.state).cash - you(momentOf('bell')).cash).toBe(60_000)
  const out = said('£1,910')
  expect(you(out.state).finances).toMatchObject({ passive: 1910, expenses: 1100 })
  const dinner = said('The castle takes ten')
  expect(you(dinner.state).stamps).toHaveLength(2)
  expect(dinner.state.dreams.find(({ id }) => id === you(dinner.state).dreamId)!.stamps).toBe(10)
  expect(you(bell.state).finances.passive).toBe(you(momentOf('bell')).finances.passive)
  expect(momentOf('start').players.find(({ name }) => name === 'Marlowe')!.dreamId).toBe('lake-cabin')
  const nearly = said('Five hotels')
  expect(nearly.state.outer.filter(({ ownerId, place }) => ownerId === YOU && place?.category === 'hotel')).toHaveLength(5)
  expect(you(nearly.state).stamps!.length - you(dinner.state).stamps!.length).toBe(8)
  const asked = said('Five hotels, and only')
  expect(asked.state.card!.publicity!.problem).toMatchObject({ group: 'guests', why: 'you own 5 hotels' })
  expect(asked.state.card!.title).toBe('The only key')
  expect(Math.max(...asked.state.card!.publicity!.costs!)).toBeLessThanOrEqual(you(asked.state).cash) // a choice, not a penalty
  expect(said('Then nobody').state.world).toMatchObject({ id: 'cards', phase: 'on' })
  expect(said('First to 80').state).toMatchObject({ closing: null, race: { flag: 80 } })
  const won = said('114 points')
  expect(won.state.scores!.map(({ total }) => total)).toEqual([114, 107])
  expect(won.state.winnerId).toBe(YOU)
})

it('gives the viewer something to press while a card is out, and an answer to everything the card offers', () => {
  const asks = ALL.filter(({ ask }) => ask)
  expect(asks.length).toBeGreaterThanOrEqual(2)
  for (const { table, ask } of asks) {
    expect(table).toBe('move')
    expect(ask!.answers).toHaveProperty([ask!.idle])
  }
})
