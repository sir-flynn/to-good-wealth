import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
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
