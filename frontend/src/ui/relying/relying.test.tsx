import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Card, Fame, GameState, Next, Outcome, Player, Relying } from '../../net/protocol'
import { card, player, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'
import { CountingOnYou } from './CountingOnYou'
import { WhoCounts } from './WhoCounts'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const markup = (node: ReactNode) => renderToStaticMarkup(node).replace(/&#x27;/g, "'")
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const panel = (now: GameState, me: Player) => markup(<ActionPanel state={now} me={me} moving={false} />)
const answer = (html: string, label: string) => [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].find(([, , inside]) => words(inside).startsWith(label))

const fame: Fame = { reputation: 48, style: 'builder', name: 'The builder', about: '', why: '', since: 1, past: [{ turn: 1, title: '', change: 0, lesson: '' }] }
const tenants = { group: 'tenants', name: 'Old tenants' } as const
const asked = (kind: 'letter' | 'problem', costs: number[], outcome?: Outcome): Card => card({
  kind, title: 'The damp at number nine', body: 'There is a wall.', taken: Boolean(outcome),
  publicity: { answers: kind === 'letter' ? ['Put it right', 'Leave it'] : ['Mend them all', 'Mend one', 'Say nothing'], costs, problem: { ...tenants, size: 2, why: 'you let 3 homes' }, outcome },
})
const known = (cash: number) => player({ ring: 'outer', cash, fame })

describe('a problem', () => {
  it('says whose it is, how big and why it came, then every answer with its price', () => {
    const page = words(panel(state([known(5_000_000)], { card: asked('problem', [1_600_000, 800_000, 0]) }), known(5_000_000)))
    const order = ['There is a wall.', 'Old tenants, large.', 'It came to you because you let 3 homes.', 'Mend them all. £1,600,000', 'Mend one. £800,000', 'Say nothing. Free'].map((part) => page.indexOf(part))
    expect(order).not.toContain(-1)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(page).not.toContain('short')
  })
  it('keeps an answer out of reach in its place, with what is missing', () => {
    const me = known(900_000)
    const page = panel(state([me], { card: asked('problem', [1_600_000, 800_000, 0]) }), me)
    const [, attributes, inside] = answer(page, 'Mend them all')!
    expect(attributes).toContain('aria-disabled="true"')
    expect(words(inside)).toContain('£700,000 short')
    expect(answer(page, 'Mend one')![1]).not.toContain('aria-disabled')
    expect(words(page)).toContain('There are no loans in The Good Life.')
  })
  it('never puts a free answer out of reach', () => {
    const me = known(-10)
    expect(answer(panel(state([me], { card: asked('problem', [1_600_000, 800_000, 0]) }), me), 'Say nothing')![1]).not.toContain('aria-disabled')
  })
  it('shows an onlooker the story, the reason and the prices, with nothing to press', () => {
    const bea = { ...known(5_000_000), id: 'bea', name: 'Bea' }
    const now = state([player(), bea], { card: asked('problem', [1_600_000, 800_000, 0]), turnId: 'bea', waiting: ['bea'] })
    const page = panel(now, now.players[0])
    for (const part of ['There is a wall.', 'It came to Bea because they let 3 homes.', 'Mend them all £1,600,000', 'Say nothing Free', 'Waiting for Bea']) expect(words(page)).toContain(part)
    expect(answer(page, 'Mend')).toBeUndefined()
  })
  it('says what it cost, why it came and what would have made it smaller', () => {
    const because = 'This came to you because you let 3 homes. It would have been smaller if you had insured your home.'
    const outcome = { chosen: 0, change: 4, reputation: 52, text: 'It is dry.', notes: [], lesson: 'Mend the cause.', paid: 1_600_000, because }
    const page = words(panel(state([known(5)], { card: asked('problem', [1_600_000, 800_000, 0], outcome) }), known(5)))
    for (const part of ['goes up by 4, to 52.', 'mend them all, for £1,600,000.', 'It is dry.', because, 'Mend the cause.', 'Continue']) expect(page).toContain(part)
  })
})

describe('a letter', () => {
  it('has two priced answers and says that it may be nothing', () => {
    const me = player({ ring: 'outer', cash: 100_000 })
    const page = panel(state([me], { card: asked('letter', [320_000, 0]) }), me)
    expect(words(page)).toContain('It may be true, or there may be nothing in it.')
    expect(words(answer(page, 'Put it right')![2])).toBe('Put it right, £320,000, £220,000 short')
    expect(answer(page, 'Leave it')![1]).not.toContain('aria-disabled')
  })
  it('never speaks of a reputation once it is answered', () => {
    const outcome = { chosen: 1, change: 0, reputation: 0, text: 'You meant to reply.', notes: [], lesson: '', because: 'It will be first in line after your dream, and one size bigger.' }
    const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
    const mine = words(panel(state([player()], { card: asked('letter', [1, 0], outcome) }), player()))
    const theirs = state([player(), bea], { card: asked('letter', [1, 0], outcome), turnId: 'bea', waiting: ['bea'] })
    expect(mine).toContain('You left it. You meant to reply. It will be first in line after your dream, and one size bigger.')
    expect(words(panel(theirs, theirs.players[0]))).toContain("Bea left it. It will be first in line after Bea's dream, and one size bigger.")
    expect(mine).not.toMatch(/reputation/i)
  })
})

const relying: Relying[] = [
  { ...tenants, size: 3, why: 'you let 4 homes', left: true },
  { group: 'staff', name: 'Staff', size: 1, why: 'you bought one business', advice: 'It would have been smaller if you had insured a business.' },
  { group: 'family', name: 'Family', size: 0, why: 'you have a child', settled: true },
  { group: 'town', name: 'The town', size: 2, why: 'everybody knows you can help' },
]
const next: Next = { ...tenants, size: 3, in: 0 }

describe('the list', () => {
  it('says who, how big, why, and what changed it or still would', () => {
    const me = player({ relying, next })
    const page = words(markup(<CountingOnYou state={state([me])} me={me} />))
    for (const part of ['First in line after the dream: Old tenants, very large.', 'Old tenants Very large You let 4 homes. You left their letter', 'Staff Small You bought one business. It would have been smaller if', 'Family Put right', 'a fifth as much']) expect(page).toContain(part)
  })
  it('counts the turns to the next problem, and what it would take', () => {
    const me = { ...known(0), relying, next: { ...next, in: 2, cost: 2_400_000 } }
    expect(words(markup(<CountingOnYou state={state([me], { turnId: 'bea' })} me={me} />))).toContain('Next problem, in 2 turns: Old tenants, very large. £2,400,000 to put it all right.')
  })
  it('tells the table in a line, without the town until there is a dream or anybody who is settled', () => {
    const line = (someone: Player) => words(markup(<WhoCounts state={state([someone], { turnId: 'bea' })} player={someone} />))
    expect(line(player({ relying, next }))).toBe('Counted on by: Old tenants, very large; Staff, small.')
    expect(line({ ...known(0), relying, next: { ...next, in: 1 } })).toBe('Counted on by: Old tenants, very large; Staff, small; The town, large. Next problem, next turn: Old tenants, very large.')
    expect(line(player())).toBe('')
  })
})

it('warns of a problem before the roll that brings it, and of the people who will count on a buyer', () => {
  const me = { ...known(5_000_000), relying, next: { ...next, in: 1, cost: 2_400_000 } }
  expect(words(panel(state([me], { phase: 'roll' }), me))).toContain('This turn brings a problem: Old tenants, very large, £2.4m to put it all right.')
  const deal = card({ kind: 'property', class: 'flat', title: 'A flat', price: 50_000, lifts: { ...tenants, size: 1 } })
  expect(words(panel(state([player()], { card: deal }), player()))).toContain('Old tenants, small')
})
