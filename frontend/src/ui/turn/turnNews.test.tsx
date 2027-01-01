import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState, Player, Suit } from '../../net/protocol'
import { onTop, slipsFor } from '../logic/slips'
import { player, state } from '../logic/testState'
import { TheMove } from './testMove'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const game = (me: Player, patch: Partial<GameState> = {}) => state([me], { phase: 'roll', turnNo: 9, ...patch })
/** All that the start of a turn says, by the dice and on the things. */
const turn = (me: Player, patch: Partial<GameState> = {}) => words(renderToStaticMarkup(<TheMove me={me} state={game(me, patch)} />))

const ending = (i: number) => ({ id: `e${i}`, name: `Company ${i}`, kind: 'bust' as const, title: '', body: '', price: 0, turn: 9, stakes: [{ playerId: 'me', kept: 10, paid: 100 * i, sold: 0, takings: 0 }] })
const endings = (count: number) => Array.from({ length: count }, (_, i) => ending(i + 1))
const letter = { title: 'Your return has gone', body: 'It was sent and paid.' }
const ministry = { news: letter } as unknown as Player['ministry']
const partner = { name: 'Kit', job: 'vet', status: 'seeing' as const, since: 1, clues: ['Kit mends coats.'], wedding: 0 }

it('leaves no news out, however much there is', () => {
  const past = [{ id: 'p', name: 'Payslip Protector', for: 'losing your job', taken: true, paid: 600, claimed: 0, turn: 9 }]
  const said = turn(player({ insurance: { policies: [], quote: null, past } as unknown as Player['insurance'] }), { endings: endings(7) })
  for (const i of [1, 2, 3, 4, 5, 6, 7]) expect(said).toContain(`Company ${i} went bust`)
  expect(said).toContain('Payslip Protector')
})

it('has a letter from the Ministry and all there is to decide by the dice, whatever else there is', () => {
  const said = turn(player({ ministry, partner }), { endings: endings(5) })
  const dice = said.indexOf('Roll the die')
  for (const part of ['Your return has gone', 'Before you roll, you can settle:', 'You are seeing Kit']) {
    expect(said).toContain(part)
    expect(said.indexOf(part)).toBeLessThan(dice)
  }
})

const rates = { base: 50, fix: 55, offer: true, decisionIn: 2, dealsIn: 12, last: null, forecast: { title: '', body: '', prices: 2, jobs: 1, tone: 1 as const } }
const lastDeal = { fixed: true, rate: 45, saved: 210, paydays: 6 }
const home = { id: 'home', name: 'Mortgage', balance: 88_000, payment: 440 }

it('says that a fixed deal has ended before anything that follows from an older choice', () => {
  const said = turn(player({ loans: [home], lastDeal }), { rates, endings: endings(2) })
  expect(said).toContain('Your fixed deal has ended')
  expect(said.indexOf('Your fixed deal has ended')).toBeLessThan(said.indexOf('You fixed at 4.5% and saved £210'))
})

it('says whether a new rate changes anything', () => {
  const moved = { ...rates, offer: false, decisionIn: 4, last: { id: 'd', from: 40, to: 50, title: '', body: '' } }
  expect(turn(player(), { rates: moved })).toContain('Nothing changes for you')
  expect(turn(player({ loans: [home] }), { rates: moved })).toContain('Your payments go up')
})

const world = { id: 'sea' as const, title: 'The sea', body: 'The sea is rising. It has not said why.', phase: 'coming' as const, left: 1, dreamOff: 0, lines: [] }
const suit: Suit = {
  id: 's', kind: 'works', fromId: 'me', toId: 'bea', what: '', harm: 100, fee: 25, seen: '', settle: 150, sorry: 100, costs: 25, lose: 300, phase: 'over',
  outcome: { result: 'won', paid: 325, facts: [], changes: [], line: '' },
}

it('says all that is told only once, however much else there is', () => {
  const me = player({ ministry, partner, vat: { news: letter } as unknown as Player['vat'] })
  const said = turn(me, { world, suits: [suit], closing: { left: 2 }, endings: endings(2) })
  for (const part of ['It arrives next round', 'in court', 'The last lap.']) expect(said).toContain(part)
})

it('has a last turn stick out of the bank book before anything that it cost or brought', () => {
  const me = player({ loans: [home] })
  const last = { closing: { left: 1 }, rates: { ...rates, offer: false, last: { id: 'd', from: 40, to: 50, title: '', body: '' } } }
  expect(turn(me, last)).toContain('This is your last turn')
  expect(onTop(slipsFor(game(me, last), me, null).book)?.slip.key).toBe('stage')
})
