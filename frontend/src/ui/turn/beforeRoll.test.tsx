import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import type { GameState, Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { suit } from '../logic/testLife'
import { player, race, score, stamps, state } from '../logic/testState'
import { placesFor } from '../table/places'
import { ArrivedMoment } from '../table/stages/arrived'
import { RollMoment } from '../table/stages/roll'
import { PlacesContext } from '../table/usePlaces'
import { LastBuys } from './BeforeRoll'
import { Welcome } from './First'
import { MissedNote } from './MissedNote'
import { missedKey, useSettled } from './settled'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})
const begun = useGame.getInitialState()
const settled = { ...useSettled.getInitialState() }
beforeAll(async () => { Welcome.fetch(); LastBuys.fetch(); await Promise.all([import('./Welcome'), import('../race/LastBuys')]) })
afterEach(() => { Object.assign(begun, { mine: null }); Object.assign(useSettled.getInitialState(), settled) })

const bea = player({ id: 'bea', name: 'Bea' })
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const props = (me: Player, patch: Partial<GameState>) => ({ state: state([me, bea], { phase: 'roll', turnNo: 9, ...patch }), me, act: () => {}, busy: false, waiting: true, moment: '9-roll', onCarryOn: () => {}, buyer: null, legacy: null, question: undefined })
const turn = (me: Player, patch: Partial<GameState> = {}, mine: Partial<Mine> | null = null) => {
  Object.assign(begun, { mine })
  const html = renderToStaticMarkup(<RollMoment {...props(me, patch)} />)
  const [slips, ...cards] = html.split(/<dialog|<div role="group"/)
  return { html, slips: words(slips), cards: words(cards.join(' ')) }
}
const missed = { turns: 2, offers: ['Flat'], before: 3000, after: 2000 }
const letter = { title: 'Your return has gone', body: 'It was sent and paid.' }

it('has nothing by the dice on a calm turn', () => {
  expect(turn(player({ cashMoves: [{ change: 900, why: 'Payday' }] })).html).toBe('')
})

it('puts each thing to settle on a slip that deals a card, with a way out that answers nothing', () => {
  const me = player({ partner: { name: 'Kit', job: 'vet', status: 'seeing', since: 1, clues: [], wedding: 0 } })
  const { html, slips } = turn(me)
  expect(slips).toContain('You are seeing Kit, a vet')
  expect(html).toContain('aria-haspopup="dialog"')
  expect(html).not.toContain('<dialog')
})

it('has a reserved dream that can be bought among them', () => {
  expect(turn(player({ ring: 'outer', cash: 9_000_000, stamps: stamps(8), reserved: 100 })).slips).toContain('Buy Starbonne?')
})

it('never folds a letter, and counts only what has more to say than its slip', () => {
  const me = player({ ministry: { news: letter } as unknown as Player['ministry'], hobbyNews: 'The bees have left.', car: { ticking: true } as Player['car'] })
  const { slips } = turn(me)
  expect(slips).toContain('Your return has gone')
  expect(slips).toMatch(/Read the news 1 piece/)
})

it('deals what happened while somebody was away by itself, until it has been read', () => {
  const me = player({ missed })
  expect(turn(me).cards).toMatch(/While you were away 2 turns were taken for you\..*Carry on/)
  Object.assign(useSettled.getInitialState(), { missed: missedKey(state([me]), missed) })
  expect(turn(me).html).not.toContain('While you were away')
})

it('keeps it back while there is a case to answer, and says so', () => {
  const { slips, cards } = turn(player({ ring: 'outer', missed }), { suits: [suit()] })
  expect(cards).toBe('')
  expect(slips).toMatch(/While you were away.*Answer the case first\. Then you can roll\..*Bea is taking you to court/)
})

it('leaves the same note beside any other moment, and never both', () => {
  const me = player({ missed })
  const note = (phase: GameState['phase']) => renderToStaticMarkup(<MissedNote state={state([me], { phase })} me={me} />)
  expect(note('card')).toContain('Got it')
  expect(note('roll')).toBe('')
})

it('welcomes somebody to The Good Life on the turn they arrive, with what only they know', () => {
  const me = player({ ring: 'outer', escapedTurn: 9, outerIncome: 40_000 })
  expect(turn(me, {}, { arrival: 'Nobody asked.' }).cards).toMatch(/Welcome to The Good Life You are out of The Grind.*£40,000 Carry on/)
  expect(turn({ ...me, carried: { paid: 1, cleared: 0, loans: [] } as unknown as Player['carried'] }, {}, { arrival: 'Nobody asked.' }).cards).toContain('Nobody asked.')
  expect(turn(me, { turnNo: 10 }).html).not.toContain('Welcome')
})

it('says by the dice that it is a second turn, and what a last one can still do', () => {
  expect(turn(player(), { race: { ...race(), second: true } }).slips).toContain('You go again: this is your second turn of the round.')
  expect(turn(player({ ring: 'outer' }), { closing: { left: 1 }, race: race(), scores: [score('me', 'Marlowe'), score('bea', 'Bea')] }).slips).toMatch(/Cash brings no points/)
})

it('leaves it on its slip on a phone, where it would lie over the bank book', () => {
  const me = player({ missed })
  const html = renderToStaticMarkup(<PlacesContext value={{ width: 390, height: 664, places: placesFor(390, 664) }}><RollMoment {...props(me, {})} /></PlacesContext>)
  expect(html).toContain('While you were away')
  expect(html).not.toMatch(/<dialog|data-lying/)
})

it('leaves the welcome on a phone to the card of the move itself', () => {
  const me = player({ ring: 'outer', escapedTurn: 9 })
  const html = renderToStaticMarkup(<PlacesContext value={{ width: 390, height: 664, places: placesFor(390, 664) }}><RollMoment {...props(me, {})} /></PlacesContext>)
  expect(html).not.toContain('Welcome')
  const dealt = renderToStaticMarkup(<PlacesContext value={{ width: 390, height: 664, places: placesFor(390, 664, { dealt: true }) }}><ArrivedMoment {...props(me, {})} /></PlacesContext>)
  expect(words(dealt)).toMatch(/Welcome to The Good Life.*Carry on/)
  expect(dealt).toMatch(/button-primary/)
})

it('lets a card that came by itself take nothing else out of reach', () => {
  const { html } = turn(player({ missed }))
  expect(html).toMatch(/<div role="group" class="[^"]*" [^>]*data-lying=""/)
  expect(html).not.toContain('<dialog') // or the keys that turn the board would stop for as long as it lies there
})
