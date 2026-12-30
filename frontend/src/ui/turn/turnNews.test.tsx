import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState, Player, Suit } from '../../net/protocol'
import { player, state } from '../logic/testState'
import { RollStage } from './RollStage'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')

/** The start of a turn, in two parts: what is in view, and what is folded away. */
function turn(me: Player, patch: Partial<GameState> = {}) {
  const page = renderToStaticMarkup(<RollStage me={me} state={state([me], { phase: 'roll', turnNo: 9, ...patch })} act={() => {}} busy={false} />)
  const folded = page.match(/<details.*<\/details>/s)?.[0] ?? ''
  return { shown: words(page.replace(folded, '')), folded: words(folded) }
}

const ending = (i: number) => ({ id: `e${i}`, name: `Company ${i}`, kind: 'bust' as const, title: '', body: '', price: 0, turn: 9, stakes: [{ playerId: 'me', kept: 10, paid: 100 * i, sold: 0, takings: 0 }] })
const endings = (count: number) => Array.from({ length: count }, (_, i) => ending(i + 1))
const letter = { title: 'Your return has gone', body: 'It was sent and paid.' }
const ministry = { news: letter } as unknown as Player['ministry']
const partner = { name: 'Kit', job: 'vet', status: 'seeing' as const, since: 1, clues: ['Kit mends coats.'], wedding: 0 }

it('shows all the news when there is little of it', () => {
  const { shown, folded } = turn(player(), { endings: endings(3) })
  for (const i of [1, 2, 3]) expect(shown).toContain(`Company ${i} went bust`)
  expect(folded).toBe('')
})

it('folds what is over three behind one line, and says how much there is', () => {
  const { shown, folded } = turn(player(), { endings: endings(7) })
  expect(shown).toContain('Company 3 went bust')
  expect(shown).not.toContain('Company 4')
  expect(folded).toContain('4 more pieces of news')
  expect(folded).toContain('Company 7 went bust')
  expect(turn(player(), { endings: endings(4) }).folded).toContain('1 more piece of news')
})

it('puts the most urgent first, whatever else there is', () => {
  const past = [{ id: 'p', name: 'Payslip Protector', for: 'losing your job', taken: true, paid: 600, claimed: 0, turn: 9 }]
  const me = player({ insurance: { policies: [], quote: null, past } as unknown as Player['insurance'] })
  const { shown, folded } = turn(me, { endings: endings(3) })
  expect(shown).not.toContain('Payslip Protector')
  expect(folded).toContain('Payslip Protector')
})

it('never folds a letter from the Ministry or anything to decide', () => {
  const { shown, folded } = turn(player({ ministry, partner }), { endings: endings(5) })
  expect(shown).toContain('Your return has gone')
  expect(shown).toContain('Before you roll, you can settle:')
  expect(shown).toContain('Kit')
  expect(shown).toContain('Company 1 went bust')
  expect(folded).toContain('4 more pieces of news')
  expect(folded).not.toMatch(/Your return has gone|Kit/)
})

it('keeps advice for a turn with less to read', () => {
  const me = player({ cash: 3500, loans: [{ id: 'card', name: 'Credit card', balance: 1500, payment: 45 }] })
  expect(turn(me).shown).toContain('Repaying your credit card')
  expect(turn(me, { endings: endings(3) }).shown).not.toContain('Repaying')
})

const rates = { base: 50, fix: 55, offer: true, decisionIn: 2, dealsIn: 12, last: null, forecast: { title: '', body: '', prices: 2, jobs: 1, tone: 1 as const } }
const lastDeal = { fixed: true, rate: 45, saved: 210, paydays: 6 }
const home = { id: 'home', name: 'Mortgage', balance: 88_000, payment: 440 }

it('says that a fixed deal has ended before anything that follows from an older choice', () => {
  const { shown, folded } = turn(player({ loans: [home], lastDeal }), { rates, endings: endings(2) })
  expect(shown).toContain('Your fixed deal has ended')
  expect(folded).toContain('You fixed at 4.5% and saved £210')
  expect(folded).not.toContain('has ended')
})

it('lets a rate that changes nothing wait behind news that does', () => {
  const moved = { ...rates, offer: false, decisionIn: 4, last: { id: 'd', from: 40, to: 50, title: '', body: '' } }
  expect(turn(player(), { rates: moved, endings: endings(3) }).folded).toContain('Nothing changes for you')
  expect(turn(player({ loans: [home] }), { rates: moved, endings: endings(3) }).shown).toContain('Your payments go up')
})

const world = { id: 'sea' as const, title: 'The sea', body: 'The sea is rising. It has not said why.', phase: 'coming' as const, left: 1, dreamOff: 0, lines: [] }
const suit: Suit = {
  id: 's', kind: 'works', fromId: 'me', toId: 'bea', what: '', harm: 100, fee: 25, seen: '', settle: 150, sorry: 100, costs: 25, lose: 300, phase: 'over',
  outcome: { result: 'won', paid: 325, facts: [], changes: [], line: '' },
}
const sealed = { left: 3, sealed: true }

it('puts what is told only once ahead of what comes round again', () => {
  const { shown, folded } = turn(player({ partner }), { world, closing: sealed, endings: endings(1) })
  expect(shown).toContain('It arrives next round')
  expect(shown).toContain('Company 1 went bust')
  expect(folded).toContain('The standings are sealed')
})

it('never folds what is told only once, however much else there is', () => {
  const me = player({ ministry, partner, vat: { news: letter } as unknown as Player['vat'] })
  const { shown, folded } = turn(me, { world, suits: [suit], closing: sealed, endings: endings(2) })
  expect(shown).toContain('It arrives next round')
  expect(shown).toContain('in court')
  expect(folded).toContain('3 more pieces of news')
})

it('still leads with a last turn', () => {
  expect(turn(player(), { closing: { left: 1, sealed: true }, endings: endings(3) }).shown).toContain('This is your last turn')
  const me = player({ ministry, partner })
  expect(turn(me, { suits: [suit], closing: { left: 1, sealed: true } }).shown).toContain('This is your last turn')
})
