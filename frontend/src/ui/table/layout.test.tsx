import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import type { Card, GameState, Player, Row, World } from '../../net/protocol'
import { useBoard } from '../../scene/store'
import { useCeremony } from '../../scene/honours/room'
import { useGuide } from '../../scene/town/guide'
import { card, player, race, score, stamps, state } from '../logic/testState'
import { TableLayout } from './Layout'
import { placesFor } from './places'
import { Seats } from './Seats'
import { PlacesContext } from './usePlaces'
import { asSettled } from './useStill'
import { Cards } from './stages/dealt'

let form = 'laptop'
vi.hoisted(() => {
  globalThis.matchMedia = ((query: string) => ({ get matches() { return /portrait/.test(query) ? form === 'upright' : /960/.test(query) ? form === 'laptop' : form !== 'upright' }, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens
const look = (wide: boolean) => Object.assign(useBoard.getInitialState(), { wide })
const at = (guide: { at: string | null; asked: boolean }) => Object.assign(useGuide.getInitialState(), { ...guide, open: guide.at !== null })
afterEach(() => { vi.unstubAllGlobals(); look(false); at({ at: null, asked: false }) })

const draw = (game: GameState, me: Player) => renderToStaticMarkup(<TableLayout state={game} me={me} moving={false} open={() => {}} />).replace(/&#x27;/g, "'")
/** What can be seen, and what a thing says of itself to whoever does not see it. */
const read = (game: GameState, me: Player) => { const html = draw(game, me); return `${html.replace(/<[^>]+>/g, ' ')} ${[...html.matchAll(/aria-label="([^"]*)"/g)].map(([, label]) => label).join(' | ')}`.replace(/\s+/g, ' ') }

for (const [name, width, height] of [['laptop', 1366, 768], ['upright', 390, 844], ['side', 844, 390]] as const) {
  const on = () => { form = name; vi.stubGlobal('innerWidth', width); vi.stubGlobal('innerHeight', height) }

  it(`${name}: says a dream can be bought, and how far it is, until it is bought`, () => {
    on()
    const me = player({ ring: 'outer', cash: 7_000_000, stamps: stamps(8), pos: 30 })
    const bill = state([me], { turnId: 'bea', waiting: ['bea'], card: card({ title: 'A setback' }) })
    expect(read(bill, me)).toContain('Reach Starbonne to buy it, 6 spaces ahead. You cannot roll past it')
    expect(read(bill, { ...me, stamps: stamps(7) })).not.toContain('to buy it')
    const there = { ...me, pos: 4 }
    expect(read(state([there], { card: card({ kind: 'dream', title: 'Starbonne' }) }), there)).not.toContain('to buy it')
  })

  it(`${name}: has the stock market in a thing of its own in either ring, and says when a company has gone`, () => {
    on()
    const bea = player({ id: 'bea', name: 'Bea' })
    const companies = [{ id: 'c', name: 'Pop', about: '', price: 9, reports: [] }]
    const endings = [{ id: 'e', name: 'Polite Parking', kind: 'bust' as const, title: '', body: '', price: 0, turn: 3, stakes: [{ playerId: 'me', kept: 10, paid: 300, sold: 0, takings: 0 }] }]
    for (const ring of ['inner', 'outer'] as const) for (const turnId of ['me', 'bea']) {
      const me = player({ ring, skipTurns: 1 })
      const html = read(state([me, bea], { companies, endings, turnNo: 4, phase: 'roll', turnId }), me)
      expect(html).toMatch(/Shares, none yet/)
      expect(html).toContain('Polite Parking went bust. You held on and lost the £300 you put in.')
    }
  })

  it(`${name}: keeps the race behind the flag, and the wide world and a contract abroad in view`, () => {
    on()
    const me = player()
    const world: World = { id: 'cards', title: 'Nobody can pay', body: 'Nobody can pay for anything.', phase: 'on', left: 2, dreamOff: 0, lines: [] }
    const row: Row = { id: 'row-1', story: 'permits', here: 'Quorrow', other: 'Perrimund', phase: 'papers', title: 'Quiet locks', body: '', left: 2, lines: [] }
    const page = read(state([me], { phase: 'roll', world, row, race: race(), scores: [score('me', 'Ada')] }), me)
    expect(page).toMatch(/Nobody can pay.*Quiet locks/)
    expect(page).toMatch(/The flag is at 75\. You have 0 points, 1st of 1\. Next \d+:/)
  })

  it(`${name}: says why the cash last changed, and no more than that`, () => {
    on()
    const me = player({ cashMoves: [{ change: 900, why: 'Payday' }, { change: -4200, why: 'The boiler' }] })
    const page = read(state([me], { phase: 'roll' }), me)
    expect(page).toContain('-£4,200 The boiler')
    expect(page).not.toContain('£900')
  })

  it(`${name}: has one move at a time, and one solid button`, () => {
    on()
    const me = player()
    for (const game of [state([me], { phase: 'roll' }), state([me], { card: card({ title: 'A setback' }) }), state([me, player({ id: 'bea', name: 'Bea' })], { phase: 'roll', turnId: 'bea' })]) {
      expect(draw(game, me).match(/id="current-move"/g)).toHaveLength(1)
      expect((draw(game, me).match(/button-primary/g) ?? []).length).toBeLessThanOrEqual(1)
    }
  })

  it(`${name}: has the dice back with the board after the whole bay, and says there whose turn it is`, () => {
    on()
    const me = player()
    const turn = state([me], { phase: 'roll' })
    expect(read(turn, me)).toMatch(name === 'laptop' ? /Roll the die.*The board Whole bay/ : /Roll the die.*Look round/)
    look(true)
    expect(read(turn, me)).toMatch(/The whole bay\..*Back to the board/)
    expect(read(turn, me)).not.toContain('Roll the die')
  })

  it(`${name}: shows the way back from a town`, () => {
    on()
    const me = player()
    at({ at: 'me', asked: true })
    expect(read(state([me], { phase: 'roll' }), me)).toMatch(/Your town.*Back to the board/)
  })

  it(`${name}: says of a card in the bay how to have it back, or has it beside the board`, () => {
    on()
    const me = player()
    const deal = state([me], { card: card({ title: 'A setback' }) })
    look(true)
    const page = read(deal, me)
    if (name === 'upright') expect(page).toMatch(/A setback is waiting Show the card/)
    else expect(page).toMatch(/A setback.*Back to the board/)
    const paused = read({ ...deal, pause: { byId: 'me', agreed: ['me'], on: true, until: 60_000 } }, me)
    if (name === 'upright') expect(paused).toContain('Show the pause')
  })
}

it('leaves the cards of an upright phone to somebody who is only taken to a town, and folds them for who asked to go or while somebody is honoured', () => {
  form = 'upright'
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('innerHeight', 844)
  const me = player()
  const deal = state([me, player({ id: 'bea', name: 'Bea' })], { card: card({ title: 'A setback' }) })
  at({ at: 'me', asked: false })
  expect(read(deal, me)).not.toContain('Show the card')
  at({ at: 'me', asked: true })
  expect(read(deal, me)).toMatch(/A setback is waiting Show the card/)
  at({ at: null, asked: false })
  const theirs = state([me, player({ id: 'bea', name: 'Bea' })], { phase: 'roll', turnId: 'bea', waiting: [] })
  expect(read(theirs, me)).toContain('See the board')
  Object.assign(useCeremony.getInitialState(), { playerId: 'bea' })
  try { expect(read(theirs, me)).toContain('Show the card') } finally { Object.assign(useCeremony.getInitialState(), { playerId: null }) }
})

it('gives a question from the press the whole width of a small phone on its side, until it is answered', () => {
  form = 'side'
  vi.stubGlobal('innerWidth', 667)
  vi.stubGlobal('innerHeight', 375)
  const me = player({ ring: 'outer' })
  const answers = ['Say nothing', 'Say sorry', 'Say more']
  const outcome = { chosen: 0, change: 0, reputation: 40, notes: [], lesson: '', text: 'They wrote it down.' }
  const things = (publicity: Card['publicity']) => read(state([me], { card: card({ kind: 'publicity', title: 'A question', publicity }), waiting: ['me'] }), me).includes('Bank book')
  expect(things({ answers })).toBe(false)
  expect(things({ answers, outcome })).toBe(true)
})

it('marks whoever has the turn with more than a colour, and your own turn apart', () => {
  const [me, bea] = [player(), player({ id: 'bea', name: 'Bea' })]
  const seats = (turnId: string) => renderToStaticMarkup(<Seats state={state([me, bea], { turnId })} me={me} slips={[]} onOpen={() => {}} />)
  for (const [width, height] of [[1366, 768], [390, 844]] as const) {
    const at = (turnId: string) => renderToStaticMarkup(<PlacesContext value={{ width, height, places: placesFor(width, height) }}><Seats state={state([me, bea], { turnId })} me={me} slips={[]} onOpen={() => {}} /></PlacesContext>)
    expect(at('bea')).toMatch(/\u2068Bea\u2069, in The Grind, [^.]*expenses, playing now/)
    expect(at('me')).toMatch(/in The Grind, [^.]*expenses, your turn/)
    expect(at('gone')).not.toMatch(/your turn|playing now/)
  }
  expect(seats('bea')).toMatch(/aria-current.*Playing now/)
  expect(seats('bea')).not.toMatch(/_yours_/)
  expect(seats('me')).toMatch(/aria-current.*_yours_.*Your turn/)
  expect(seats('gone')).not.toContain('aria-current')
})

it('counts nothing once the table plays on after the end', () => {
  form = 'laptop'
  const me = player({ ring: 'outer', name: 'Ada' })
  expect(read(state([me], { phase: 'roll' }), me)).toMatch(/\u2068Ada\u2069, The Good Life/)
})

it('gives nothing away by points, a report or the flag while a piece still moves', () => {
  form = 'laptop'
  const me = player({ ring: 'outer', name: 'Ada', stamps: stamps(1) })
  const report = { title: '', body: '', price: 30, sales: 0, runway: 7, bosses: 0 as const }
  const jam = { id: 'JAM', name: 'Jam', about: '', price: 21, reports: [] }
  const before = state([me], { phase: 'roll', race: race({ flag: 80 }), scores: [score('me', 'Ada', { total: 25 })], companies: [jam] })
  const now = state([me], { phase: 'card', card: card({ title: 'Secret' }), race: race({ flag: 75 }), scores: [score('me', 'Ada', { total: 45 })], companies: [{ ...jam, price: 30, reports: [report] }], turnNo: 2 })
  const shown = asSettled(now, before)
  expect([shown.race, shown.scores, shown.companies]).toEqual([before.race, before.scores, before.companies])
  const page = renderToStaticMarkup(<TableLayout state={shown} me={me} moving open={() => {}} />)
  expect(page).toContain('The flag is at 80. You have 25 points')
  expect(page).not.toContain('Secret')
})
