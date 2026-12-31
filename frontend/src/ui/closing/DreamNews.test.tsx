import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { card, player, stamps, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'
import { GoalLine } from './GoalLine'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const read = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const fame = { reputation: 40, style: 'builder' as const, name: 'The builder', about: '', why: 'You bought one thing.', since: 1, past: [] }
const buyer = player({ id: 'bea', name: 'Bea', ring: 'outer', fame, dreamTurn: 1, stamps: stamps(8) })
const grinder = player()
const saver = player({ ring: 'outer', cash: 5_000_000, stamps: stamps(5) })

const game = (me: Player, patch: Partial<GameState> = {}) =>
  state([buyer, me], {
    turnId: 'bea', waiting: ['bea'], card: card({ kind: 'dream', title: 'Starbonne', taken: true }),
    closing: { left: 11, worth: { freedom: 10, stamp: 0, reputation: 0 } },
    scores: [
      { playerId: 'bea', name: 'Bea', freedom: 10, dream: 30, dreamWorth: 30, stamps: 0, reputation: 10, kept: 25, total: 75 },
      { playerId: 'me', name: 'Marlowe', freedom: 0, dream: 0, dreamWorth: 30, stamps: 0, reputation: 0, kept: 15, total: 15 },
    ],
    ...patch,
  })
const panel = (now: GameState, me: Player) => read(<ActionPanel state={now} me={me} moving={false} />)

it('tells the buyer they won it, then the new goal, what still counts and how long there is', () => {
  const page = panel(game(saver), buyer)
  for (const words of ['You won your dream', 'Starbonne is yours.', 'Now finish with the most points.', '75 points, 1st of 2. Marlowe has 15.', '10 points for your name.', '11 rounds left, counting this one.', 'Carry on']) expect(page).toContain(words)
  expect(page).not.toContain('Continue')
})

it('leaves out the place of a buyer while the standings are sealed', () => {
  const sealed = game(saver)
  const page = panel({ ...sealed, closing: { ...sealed.closing!, left: 2, sealed: true }, scores: [sealed.scores![0]] }, buyer)
  expect(page).toContain('75 points.')
  expect(page).not.toContain('points,')
})

it('tells everybody else the game goes on, and the best thing they can still do', () => {
  const page = panel(game(grinder), grinder)
  for (const words of ['Bea won their dream', 'The game goes on.', '75 points for Bea. You have 15, 2nd of 2.', '11 rounds left', '10 for leaving The Grind. You need another £1,001 a month.']) expect(page).toContain(words)
  expect(page).not.toContain('for your dream')
  const outside = panel(game(saver), saver)
  for (const words of ['You need £2m more and 3 more stamps.', '30 for your dream.']) expect(outside).toContain(words)
  expect(outside).not.toContain('leaving The Grind')
})

it('offers only what the turns they have left can bring', () => {
  const last = { left: 1, worth: { freedom: 10, stamp: 0, reputation: 0 } }
  const free = player({ finances: { passive: 2000, income: 4000, expenses: 1000, cashflow: 3000 } })
  const ready = player({ ring: 'outer', cash: 9_000_000, stamps: stamps(8) })
  const seats = (me: Player, played: boolean) => ({ players: played ? [me, buyer] : [buyer, me], closing: last })
  for (const me of [free, grinder, ready, saver, { ...saver, fame }]) {
    const page = panel(game(me, seats(me, true)), me)
    expect(page).toContain('1 round left. You have had your last turn.')
    for (const words of ['leaving The Grind', 'for your dream', 'new stamp', 'for your name.']) expect(page).not.toContain(words)
  }
  const once = (me: Player) => panel(game(me, seats(me, false)), me)
  for (const words of ['You leave on your next turn.', 'You have one more turn.']) expect(once(free)).toContain(words)
  expect(once(grinder)).not.toContain('leaving The Grind')
  expect(once(ready)).toContain('You only have to reach it.')
  expect(once(ready)).not.toContain('new stamp')
  expect(once(saver)).not.toContain('for your dream')
  const twoRounds = { closing: { ...last, left: 2 } }
  expect(panel(game(grinder, twoRounds), grinder)).toContain('You need another')
  expect(panel(game(saver, twoRounds), saver)).not.toContain('for your dream')
})

it('waits for them after the card has gone, and even through the next roll', () => {
  const later = game(saver, { phase: 'roll', turnId: 'me', turnNo: 2, card: null, waiting: [] })
  expect(panel(later, saver)).toContain('Bea won their dream')
  expect(panel({ ...later, turnNo: 9 }, saver)).toContain('Your turn')
})

it('tells somebody who bought a reserved dream before their roll, and then lets them roll', () => {
  const now = game(saver, { phase: 'roll', turnNo: 1, card: null, waiting: [] })
  expect(panel(now, buyer)).toContain('You won your dream')
  expect(panel({ ...now, turnNo: 3 }, buyer)).toContain('Your turn')
})

it('keeps the goal, the points and the time left in view from then on', () => {
  const line = (now: GameState) => read(<GoalLine state={now} me={saver} open={() => {}} />)
  expect(line(game(saver))).toContain('Most points wins 15 points, 2nd of 2 11 rounds left')
  expect(line(game(saver, { closing: { left: 1 } }))).toContain('Last round')
  const sealed = line(game(saver, { closing: { left: 2, sealed: true }, scores: [game(saver).scores![1]] }))
  expect(sealed).toContain('Standings sealed You have 15 points 2 rounds left')
  expect(sealed).not.toContain(' of ')
  expect(line(state([saver]))).toBe('')
})
