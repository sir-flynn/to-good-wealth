import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Card, GameState, Player } from '../../net/protocol'
import { Offers } from '../haggling/Offers'
import { quarters } from '../logic/testEmpire'
import { card, holding, player, state } from '../logic/testState'
import { FORMS } from '../table/forms'
import { formOf } from '../logic/formOf'
import { CardStage } from './CardStage'

vi.hoisted(() => {
  globalThis.matchMedia = ((query: string) => ({ matches: query.includes('max-height'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const STORY = 'The agent keeps his hand over the ceiling.'
const page = (more: Partial<Card>, me: Player = player(), patch: Partial<GameState> = {}) => {
  const shown = card({ id: 'd', title: 'Flat', body: STORY, ...more })
  const table = state([me, player({ id: 'bea', name: 'Bea' })], { card: shown, ...patch })
  const Form = FORMS[formOf(shown, table)]
  return renderToStaticMarkup(<Form card={shown} state={table} me={me} act={() => {}} busy={false} />).replace(/&#x27;/g, "'")
}
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const buttons = (html: string) => [...html.matchAll(/<button[^>]*class="button[^>]*>(.*?)<\/button>/g)].map(([, inside]) => words(inside).trim())
const deal = { kind: 'property', class: 'flat', price: 60_000, mortgage: 57_000, cashflow: 200, cost: 3000 } as const
const theirs = { turnId: 'bea', waiting: ['bea'] }

it('has a button for the story wherever a short screen leaves the story out', () => {
  const bill = card({ id: 'b', kind: 'bill', title: 'Boiler', body: STORY, cost: 100 })
  const html = renderToStaticMarkup(<CardStage card={bill} state={state([player()], { card: bill })} me={player()} act={() => {}} busy={false} />)
  expect(html).toMatch(/<header.*aria-expanded="false"[^>]*>The story.*<\/header>/)
  expect(html).toContain(STORY)
})

it('always has it on paper, for deals, shares and buyers', () => {
  for (const more of [deal, { kind: 'shares', price: 10, cashflow: 0 }, { kind: 'market', class: 'flat', mult: 120 }, { kind: 'venture', cost: 100 }, { kind: 'company', effect: 'grow', cost: 100 }] as Partial<Card>[]) {
    expect(page(more)).toContain('data-on="paper"')
    expect(page(more)).toContain(STORY)
    expect(page(more)).not.toContain('>The story')
  }
})

it('has what is still to be answered last, and one solid button only where there is one thing to do', () => {
  const offers = [57_000]
  const poor = player({ cash: 10 })
  expect(buttons(page({ ...deal, offers }))).toEqual(['Buy it', 'Make an offer', 'Leave it'])
  expect(buttons(page({ ...deal, offers }, poor))).toEqual(['Make an offer', 'Leave it'])
  expect(buttons(page(deal, poor))).toEqual(['Buy it , £2,990 short', 'Borrow £3,000 , £300 a month until repaid', 'Leave it'])
  for (const html of [page({ ...deal, offers }), page(deal), page(deal, poor), page({ kind: 'shares', price: 10 })]) expect(html).not.toContain('button-primary')
  for (const html of [page({ ...deal, taken: true }), page({ kind: 'market', class: 'flat', mult: 120 }), page({ kind: 'shares', price: 10, taken: true })]) expect(html.match(/button-primary/g)).toHaveLength(1)
})

it('sends just what was pressed', () => {
  const sent: unknown[] = []
  const shown = card({ ...deal, offers: [57_000, 54_000], quarters: [1, 2] })
  const tree = (me: Player, patch: Partial<GameState> = {}) => Offers({ card: shown, state: state([me], { card: shown, ...patch }), me, act: (action) => sent.push(action), busy: false, whenSettled: (press) => press(), goTo: null, onBack: () => sent.push('back') })
  const rows = (node: unknown): { onPress: () => void; label: string; shut?: boolean }[] => [node].flat(9).flatMap((one) => {
    const props = (one as { props?: { children?: unknown; onPress?: () => void } } | null)?.props
    return props?.onPress ? [props as never] : props?.children ? rows(props.children) : []
  })
  for (const { onPress } of rows(tree(player()))) onPress()
  expect(sent).toEqual([{ type: 'buy' }, { type: 'haggle', amount: 57_000 }, { type: 'haggle', amount: 54_000 }])
  expect(rows(tree(player({ cash: 1 }))).map(({ shut }) => Boolean(shut))).toEqual([true, false, false]) // an offer may be made without the money for it
  // where it has to be said which quarter it goes to, the card asks that first
  expect(rows(tree(player({ ring: 'outer' }), { quarters: quarters() }))).toHaveLength(2)
})

it('shows others one figure and what came of it, and nothing of its own player', () => {
  const seller = 'The van is booked.'
  const watched = page({ ...deal, seller, offers: [57_000] }, player({ cash: 1234 }), theirs)
  for (const said of ["Bea's card", 'Flat', '£3,000']) expect(words(watched)).toContain(said)
  expect(buttons(watched)).toEqual([])
  expect(words(watched)).not.toMatch(/1,234|short|Borrow/)
  const haggle = { asked: 60_000, offered: 50_000, answer: 'gone' as const, reply: 'Goodbye.' }
  const gone = words(page({ ...deal, seller, haggle, floor: 57_000 }, player(), theirs))
  expect(gone).toContain('The offer was £50,000, and the deal is gone.')
  expect(gone).not.toContain('You pushed too hard')
  expect(words(page({ ...deal, taken: true }, player(), theirs))).toContain('Bea bought it.')
})

it('lets somebody sell on another\'s turn, when a card for what they hold comes up', () => {
  const me = player({ holdings: [holding({ kind: 'shares', class: 'DRZL', qty: 40, price: 5, mortgage: 0 })] })
  const html = page({ kind: 'shares', class: 'DRZL', price: 10, low: 5, high: 40 }, me, { turnId: 'bea', waiting: ['bea', 'me'] })
  expect(buttons(html).slice(-2)).toEqual(['Sell 40 for £400', 'Keep them'])
  expect(buttons(html)).not.toContain('Buy more')
})
