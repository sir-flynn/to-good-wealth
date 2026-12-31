import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Card, Fame, GameState, Next, Outcome, Player, Relying } from '../../net/protocol'
import { forTheBuyer } from '../logic/dreamNews'
import { nextInLine, problemAhead } from '../logic/relying'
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
const tenants = { group: 'tenants', name: 'Tenants' } as const
const asked = (kind: 'letter' | 'problem', costs: number[], outcome?: Outcome): Card => card({
  kind, title: 'The damp at number nine', body: 'There is a wall.', taken: Boolean(outcome),
  publicity: { answers: kind === 'letter' ? ['Put it right', 'Leave it'] : ['Mend them all', 'Mend one', 'Say nothing'], costs, problem: { ...tenants, size: 2, why: 'you let 3 homes' }, outcome },
})
const known = (cash: number) => player({ ring: 'outer', cash, fame, dreamTurn: 1 })

describe('a problem', () => {
  it('says whose it is, how big and why it came, then every answer with its price', () => {
    const page = words(panel(state([known(5_000_000)], { card: asked('problem', [1_600_000, 800_000, 0]) }), known(5_000_000)))
    const order = ['There is a wall.', 'Tenants, large.', 'It came to you because you let 3 homes.', 'Mend them all. £1,600,000', 'Mend one. £800,000', 'Say nothing. Free'].map((part) => page.indexOf(part))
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
    expect(words(page)).toContain('Paying the most is not always it. There are no loans out here.')
  })
  it('does not tell somebody with one answer left that reading will help', () => {
    const me = known(700_000)
    const page = words(panel(state([me], { card: asked('problem', [1_600_000, 800_000, 0]) }), me))
    expect(page).toContain('You can only pay for one of these. There are no loans out here. Cash kept back buys you a choice next time.')
    expect(page).not.toContain('The words say what is right')
  })
  it('never puts a free answer out of reach', () => {
    const me = known(-10)
    expect(answer(panel(state([me], { card: asked('problem', [1_600_000, 800_000, 0]) }), me), 'Say nothing')![1]).not.toContain('aria-disabled')
  })
  it('shows an onlooker the story, the reason and the prices, with nothing to press', () => {
    const bea = { ...known(5_000_000), id: 'bea', name: 'Bea' }
    const now = state([player(), bea], { turnNo: 20, card: asked('problem', [1_600_000, 800_000, 0]), turnId: 'bea', waiting: ['bea'] })
    const page = panel(now, now.players[0])
    for (const part of ['There is a wall.', 'It came to Bea because they let 3 homes.', 'Mend them all £1,600,000', 'Say nothing Free', 'Waiting for Bea']) expect(words(page)).toContain(part)
    expect(words(page)).toContain('Bea was told: “There is a wall.”')
    expect(answer(page, 'Mend')).toBeUndefined()
  })
  it('tells an onlooker how it ended, after what it was about', () => {
    const bea = { ...known(5_000_000), id: 'bea', name: 'Bea' }
    const outcome = { chosen: 0, change: 4, reputation: 52, text: 'They sent you the hat.', notes: ['Sam was beside you.'], lesson: 'Mend the cause.', because: 'This came to you because you let 3 homes.' }
    const now = state([player(), bea], { turnNo: 20, card: asked('problem', [1_600_000, 800_000, 0], outcome), turnId: 'bea', waiting: ['bea'] })
    const page = words(panel(now, now.players[0]))
    const order = ['Bea was told: “There is a wall.”', 'Bea: reputation +4, to 52. They chose: mend them all.', 'Then they heard: “They sent you the hat.”', 'This came to Bea because they let 3 homes.', 'Mend the cause.'].map((part) => page.indexOf(part))
    expect(order).not.toContain(-1)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(page).not.toContain('Sam was beside')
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
    expect(words(page)).toContain('It may be true or not. A true one that you leave comes back bigger.')
    expect(words(answer(page, 'Put it right')![2])).toBe('Put it right, £320,000, £220,000 short')
    expect(answer(page, 'Leave it')![1]).not.toContain('aria-disabled')
  })
  it('says what a true one did to a reputation', () => {
    const outcome = { chosen: 0, change: 3, reputation: 43, text: 'It is dry.', notes: [], lesson: '', paid: 1, because: 'That is settled for good.' }
    expect(words(panel(state([player()], { card: asked('letter', [1, 0], outcome) }), player()))).toContain('You put it right, for £1. Reputation +3, to 43. It is dry.')
  })
  it('never speaks of a reputation that has not moved', () => {
    const outcome = { chosen: 1, change: 0, reputation: 0, text: 'You meant to reply.', notes: [], lesson: '', because: 'It will be first in line after your dream, and one size bigger.' }
    const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
    const mine = words(panel(state([player()], { card: asked('letter', [1, 0], outcome) }), player()))
    const theirs = state([player(), bea], { card: asked('letter', [1, 0], outcome), turnId: 'bea', waiting: ['bea'] })
    expect(mine).toContain('You left it. You meant to reply. It will be first in line after your dream, and one size bigger.')
    expect(words(panel(theirs, theirs.players[0]))).toContain("Bea left it. Then they heard: “You meant to reply.” It will be first in line after Bea's dream, and one size bigger.")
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
    for (const part of ['First in line after the dream: Tenants, very large.', 'Tenants Very large You let 4 homes. You left their letter', 'Staff Small You bought one business. It would have been smaller if', 'Family Put right', 'a fifth as much']) expect(page).toContain(part)
  })
  it('counts the turns to the next problem, and what it would take', () => {
    const me = { ...known(0), relying, next: { ...next, in: 2, cost: 2_400_000 } }
    expect(words(markup(<CountingOnYou state={state([me], { turnId: 'bea' })} me={me} />))).toContain('Next problem, in 2 turns: Tenants, very large. £2,400,000 to put it all right.')
  })
  it('tells the table in a line, without the town until there is a dream or anybody who is settled', () => {
    const line = (someone: Player) => words(markup(<WhoCounts state={state([someone], { turnId: 'bea' })} player={someone} />))
    expect(line(player({ relying, next }))).toBe('Counted on by: Tenants, very large; Staff, small.')
    expect(line({ ...known(0), relying, next: { ...next, in: 1 } })).toBe('Counted on by: Tenants, very large; Staff, small; The town, large. Next problem, next turn: Tenants, very large.')
    expect(line(player())).toBe('')
  })
})

describe('near the end', () => {
  const last = { left: 1, firstId: 'me', worth: { freedom: 20, stamp: 3, reputation: 40 } } as GameState['closing']
  const owner = (turns: number): Player => ({ ...known(0), relying, next: { ...next, in: turns, cost: 2_400_000 } })
  const all = (me: Player, now: GameState) => [words(markup(<CountingOnYou state={now} me={me} />)), words(markup(<WhoCounts state={now} player={me} />)), nextInLine(now, me)?.when ?? '', problemAhead(now, me) ?? ''].join(' ')
  it('promises no problem that the game will not last long enough to bring', () => {
    const me = owner(2)
    expect(all(me, state([me], { phase: 'roll', closing: last }))).not.toMatch(/Next problem|brings a problem|A problem comes/)
    expect(words(panel(state([me], { phase: 'roll', turnNo: 20, closing: last }), me))).toContain('What you own and what people think of you still bring points')
    const after = owner(1)
    expect(all(after, state([after], { closing: last }))).not.toMatch(/Next problem|brings a problem|A problem comes/) // their last card is on the table
    const waiting = state([after, player({ id: 'bea' })], { phase: 'roll', turnId: 'bea', closing: last })
    expect(all(after, waiting)).not.toMatch(/Next problem|brings a problem|A problem comes/) // and they have gone before
  })
  it('counts the turns to a problem, and says when the press come halfway', () => {
    const ahead = (turns: number) => problemAhead(state([owner(turns)], { phase: 'roll' }), owner(turns))
    expect(ahead(8)).toMatch(/^A problem comes in 7 turns: Tenants, very large/)
    expect(ahead(5)).toMatch(/^The press are waiting\. A problem comes in 4 turns/)
    expect(ahead(2)).toMatch(/^A problem comes next turn/)
  })
  it('still says what the last turn will bring', () => {
    const me = owner(1)
    expect(all(me, state([me], { phase: 'roll', closing: last }))).toMatch(/Next problem, this turn.*This turn brings a problem/)
    const waiting = state([player({ id: 'bea' }), me], { phase: 'roll', turnId: 'bea', closing: last })
    expect(all(me, waiting)).toContain('Next problem, next turn')
    const two = owner(2)
    expect(all(two, state([two], { phase: 'roll', closing: { ...last!, left: 2 } }))).toContain('Next problem, next turn')
  })
  it('leaves it out of the news of a dream bought on the last turn', () => {
    const me = owner(2)
    const scores = [{ playerId: 'me', name: 'Marlowe', total: 120, dream: 60, freedom: 20, stamps: 0, reputation: 40, dreamTurn: 9 }] as unknown as GameState['scores']
    const facts = (left: number) => forTheBuyer(state([me], { closing: { ...last!, left }, scores }), me).map(({ words: line }) => line).join(' ')
    expect(facts(1)).not.toContain('first problem')
    expect(facts(3)).toContain('first problem')
  })
})

it('warns of a problem before the roll that brings it, and of the people who will count on a buyer', () => {
  const me = { ...known(5_000_000), relying, next: { ...next, in: 1, cost: 2_400_000 } }
  expect(words(panel(state([me], { phase: 'roll', turnNo: 20 }), me))).toContain('This turn brings a problem: Tenants, very large, £2.4m to put it all right.')
  const deal = card({ kind: 'property', class: 'flat', title: 'A flat', price: 50_000, lifts: { ...tenants, size: 1 } })
  expect(words(panel(state([player()], { card: deal }), player()))).toContain('Tenants, small')
})
