import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Card, GameState, Happening, Player } from '../../net/protocol'
import { CardStage } from '../card/CardStage'
import { aboutOwned, saleFacts } from '../logic/owning'
import { paysThere, quarterAt, standsWords, takenFrom, takenWords, wouldTake } from '../logic/quarters'
import { quarter, quarters } from '../logic/testEmpire'
import { card, holding, player, race, score, state } from '../logic/testState'
import { RaceDialog } from '../race/RaceDialog'
import { Flag } from '../table/Corner'
import { HoldingSheet } from '../works/HoldingSheet'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1')
const me = player({ ring: 'outer', cash: 5_000_000 })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const table = (patch: Partial<GameState> = {}, who: Player = me) => state([who, bea], { quarters: quarters(), race: race(), scores: [score('me', 'Marlowe', { total: 40, freedom: 40, inHand: 10 }), score('bea', 'Bea', { total: 45, freedom: 45, inHand: 10 })], ...patch })

it('finds the quarter of a space', () => {
  expect([0, 7, 8, 23, 24, 31].map((space) => quarterAt(table(), space))).toEqual([1, 1, 2, 3, 4, 4])
  expect(quarterAt(state([me]), 3)).toBeUndefined()
})

it('knows what would win a quarter: more than anybody else, and not only as much', () => {
  const wins = (id: 1 | 2 | 3 | 4, adds: number) => wouldTake(table(), me, id, adds)
  expect([wins(1, 30_000), wins(1, 30_001)]).toEqual([false, true])
  expect(wins(2, 500_000)).toBe(false) // it is theirs already
  expect([wins(3, 1), wins(4, 1), wins(4, 0)]).toEqual([true, true, false])
})

it('takes away what loses money there, which the server does not list', () => {
  const losing = { ...me, holdings: [holding({ quarter: 4, cashflow: -50_000 }), holding({ id: 'far', quarter: 2, cashflow: -90_000 })] }
  expect(paysThere(table(), losing, 4)).toBe(-50_000)
  expect(wouldTake(table(), losing, 4, 50_000)).toBe(false)
  expect(wouldTake(table(), losing, 4, 60_000)).toBe(true)
})

it('leaves out what something already paid as it came out of The Grind', () => {
  const grown = { ...me, holdings: [holding({ quarter: 4, cashflow: 90_000, arrived: 90_000 })] }
  expect(paysThere(table(), grown, 4)).toBe(0)
  expect(wouldTake(table(), grown, 4, 1)).toBe(true)
  const spoiled = { ...me, holdings: [holding({ quarter: 4, cashflow: 60_000, arrived: 90_000 })] }
  expect(paysThere(table(), spoiled, 4)).toBe(0) // it still pays, so it takes nothing away
  const losing = { ...me, holdings: [holding({ quarter: 4, cashflow: -10_000, arrived: 90_000 })] }
  expect(paysThere(table(), losing, 4)).toBe(-10_000)
})

it('says before a big deal is bought what each of its two quarters would come to', () => {
  const deal = (patch: Partial<Card> = {}) => card({ kind: 'business', class: 'brewery', title: 'The brewery', cost: 1_000_000, price: 1_000_000, cashflow: 40_000, sayso: true, quarters: [1, 2], ...patch })
  const page = (now: Card, who = me) => words(<CardStage card={now} state={table({ card: now }, who)} me={who} act={() => {}} busy={false} />)
  expect(page(deal())).toContain('Buy it, in the Harbour. It would be yours, worth 10 at the end.')
  expect(page(deal())).toContain('Buy it, in the Market. You run it already.')
  expect(page(deal({ cashflow: 10_000 }))).toContain('Buy it, in the Harbour. Bea would still run it, by £20,000.')
  const poor = page(deal(), { ...me, cash: 10 })
  expect(poor).toContain('Buy it, £999,990 short')
  expect(poor).not.toContain('in the Harbour')
  const bought = { ...me, holdings: [holding({ name: 'The brewery', kind: 'business', quarter: 2, cashflow: 40_000 })] }
  expect(page(deal({ taken: true }), bought)).toContain('It stands in the Market, which you run.')
})

it('keeps one way to buy where there is nothing to choose', () => {
  const deal = card({ kind: 'business', class: 'kiosk', title: 'The kiosk', cost: 1000, price: 1000, cashflow: 40 })
  expect(words(<CardStage card={deal} state={table({ card: deal })} me={me} act={() => {}} busy={false} />)).toMatch(/Buy it Leave it/)
})

it('says which quarter a hotel is in before a stake in it is bought', () => {
  const stake = card({ kind: 'venture', title: 'The Grand', cost: 1000, cashflow: 40_000 })
  const at = (pos: number) => { const who = { ...me, pos }; return words(<CardStage card={stake} state={table({ card: stake }, who)} me={who} act={() => {}} busy={false} />) }
  expect(at(2)).toContain('The Harbour. It would be yours, worth 10 at the end.')
  expect(at(28)).toContain('The Old Town. It would be yours')
})

it('says of what somebody owns where it stands, and what doing it up would win', () => {
  const shop = holding({ kind: 'business', name: 'The bakery', cashflow: 90_000, quarter: 1, ways: [{ cost: 90_000, adds: 40_000, risk: 0 }] })
  expect(aboutOwned(table(), shop)).toMatch(/, in the Harbour$/)
  expect(aboutOwned(state([me]), shop)).not.toContain('Harbour')
  const sheet = (thing: typeof shop) => words(<HoldingSheet holding={thing} state={table({ phase: 'roll' })} me={me} busy={false} onClose={() => {}} onImprove={() => {}} onSell={() => {}} />)
  expect(sheet(shop)).toContain('This would give you the Harbour.')
  expect(sheet({ ...shop, quarter: 2 })).not.toContain('This would give you')
})

it('says what of it counts, for something that came out of The Grind', () => {
  const hotel = holding({ kind: 'hotel', name: 'The Grand', quarter: 4, cashflow: 300_000, arrived: 400_000, runDown: true, ways: [{ cost: 90_000, adds: 100_000, risk: 0 }] })
  const owner = { ...me, holdings: [hotel] }
  const now = table({ phase: 'roll' }, owner)
  const sheet = (thing: typeof hotel) => words(<HoldingSheet holding={thing} state={now} me={{ ...me, holdings: [thing] }} busy={false} onClose={() => {}} onImprove={() => {}} onSell={() => {}} />)
  expect(sheet(hotel)).toContain('in the Old Town, where none of it counts yet.')
  expect(sheet(hotel)).toContain('It already paid £400,000 as you brought it out of The Grind. For the quarter only what it pays above that counts.')
  expect(sheet(hotel)).toContain('None of that counts for its quarter.')
  expect(sheet(hotel)).not.toContain('This would give you')
  const better = sheet({ ...hotel, cashflow: 420_000 })
  expect(better).toContain('where £20,000 of it counts.')
  expect(better).toContain('This would give you the Old Town.')
  expect(sheet({ ...hotel, cashflow: 320_000 })).toContain('Only £20,000 of that counts for its quarter.')
  expect(sheet({ ...hotel, arrived: undefined })).not.toMatch(/The Grind|counts/)
  expect(words(<RaceDialog state={now} me={owner} onClose={() => {}} />)).toContain('The Old Town Nobody runs it. What you have there does not count for anything yet.')
})

it('warns that a sale would lose a quarter, and only then', () => {
  const shop = (cashflow: number, patch: Partial<ReturnType<typeof holding>> = {}) => holding({ kind: 'business', quarter: 2, cashflow, quick: 1000, ...patch })
  const said = (thing: ReturnType<typeof holding>, patch: Partial<GameState> = {}) => saleFacts(table(patch), me, thing).join(' ')
  expect(said(shop(80_000))).toContain('You would no longer run the Market.')
  expect(said(shop(30_000))).not.toContain('no longer run')
  const pressed = { quarters: [quarter(2, { me: 80_000, bea: 60_000 })] }
  expect(said(shop(20_000), pressed)).not.toContain('no longer run') // level is enough to keep it
  expect(said(shop(20_001), pressed)).toContain('no longer run')
  expect(said(shop(20_000, { works: { level: 1, started: 1, left: 1, adds: 5000 } }), pressed)).toContain('no longer run')
  expect(said(shop(400_000, { arrived: 400_000 }))).not.toContain('no longer run')
  expect(said(shop(90_000, { quarter: 1 }))).not.toContain('no longer run') // it is Bea's
})

it('shows in the race who runs what, and what is in hand apart from every total', () => {
  const sheet = words(<RaceDialog state={table()} me={me} onClose={() => {}} />)
  for (const part of ['The four quarters', 'Each is worth 10 points at the end, and nothing before that.', 'The Harbour Bea runs it, £120,000 a payday. You: £90,000.', 'The Market You run it, £80,000 a payday. Nobody else has anything there that pays.', 'The Gardens Nobody runs it: Bea and you are level on £50,000.', 'The Old Town Nobody runs it. You have nothing there that pays.', '40 Freedom 40. In hand 10']) expect(sheet).toContain(part)
  expect(renderToStaticMarkup(<Flag state={table({ phase: 'roll' })} me={me} open={() => {}} />)).toContain('You have 40 points and 10 in hand')
  expect(words(<RaceDialog state={table({ quarters: undefined, scores: [score('me', 'Marlowe')] })} me={me} onClose={() => {}} />)).not.toMatch(/quarter|hand/)
})

it('tells somebody once who has taken a quarter from them, by the last word on it', () => {
  const taken = (seq: number, ref: string, playerId: string, otherId?: string): Happening => ({ seq, kind: 'quarter-taken', ref, playerId, otherId, shot: 3 })
  const now = table({ happenings: [taken(1, '1', 'bea', 'me'), taken(2, '2', 'bea', 'me'), taken(3, '2', 'me', 'bea')] })
  expect(takenFrom(now, 'me').map(({ seq }) => seq)).toEqual([1])
  expect(takenWords(now, takenFrom(now, 'me')[0], me)).toBe('Bea has taken the Harbour from you, by £30,000 a payday.')
  expect(takenFrom({ ...now, quarters: [quarter(1, { me: 5 })] }, 'me')).toEqual([])
})

it('says plainly where nothing would come of it', () => {
  expect(standsWords(table(), me, 1, 30_000, 10)).toBe('Bea would still run it, since level is not enough.')
  expect(standsWords(table(), me, 4, -10, 10)).toBe('Nobody would run it yet.')
})
