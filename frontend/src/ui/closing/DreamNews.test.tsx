import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, expect, it, vi } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { card, player, race, score, stamps, state } from '../logic/testState'
import { Flag } from '../table/Corner'
import { Seats } from '../table/Seats'
import { ActionPanel } from '../turn/ActionPanel'
import { Cards } from '../table/stages/dealt'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

/** What the flag says to whoever does not see it, and all that stands on it. */
const flag = (now: GameState, who: Player) => renderToStaticMarkup(<Flag state={now} me={who} open={() => {}} />).replace(/<button[^>]*aria-label="([^"]*)"[^>]*>/, '$1 ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const read = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const fame = { reputation: 40, style: 'builder' as const, name: 'The builder', about: '', why: 'You bought one thing.', since: 1, past: [] }
const buyer = player({ id: 'bea', name: 'Bea', ring: 'outer', fame, dreamTurn: 1, stamps: stamps(8) })
const grinder = player()
const saver = player({ ring: 'outer', cash: 5_000_000, stamps: stamps(5) })

const game = (me: Player, patch: Partial<GameState> = {}) =>
  state([buyer, me], {
    turnId: 'bea', waiting: ['bea'], card: card({ kind: 'dream', title: 'Starbonne', taken: true }),
    race: race(), closing: { left: 11 },
    scores: [
      score('bea', 'Bea', { freedom: 10, dream: 30, dreamWorth: 30, reputation: 10, kept: 25, pays: 750_000, total: 75 }),
      score('me', 'Marlowe', { dreamWorth: 30, kept: 15, pays: 400_000, total: 15 }),
    ],
    ...patch,
  })
const panel = (now: GameState, me: Player) => read(<ActionPanel state={now} me={me} moving={false} />)

it('tells the buyer they won it, then the new goal, what still counts and how long there is', () => {
  const page = panel(game(saver), buyer)
  for (const words of ['You won your dream', 'Starbonne is yours.', 'Now finish with the most points.', '75 points, 1st of 2. Marlowe has 15.', '5 Have a reputation of 50. Yours is 40.', '11 rounds left, counting this one.', 'Carry on']) expect(page).toContain(words)
  expect(page.match(/Carry on/g)).toHaveLength(1) // and nothing of the card beneath it
})

it('tells everybody else the game goes on, and the best thing they can still do', () => {
  const page = panel(game(grinder), grinder)
  for (const words of ['Bea won their dream', 'The game goes on.', '75 points for Bea. You have 15, 2nd of 2.', '11 rounds left', '10 Leave The Grind. You need another £1,001 a month coming in.']) expect(page).toContain(words)
  expect(page).not.toContain('Buy Starbonne')
  const outside = panel(game(saver), saver)
  expect(outside).toContain('30 Buy Starbonne. You need £2m and 3 more stamps.')
  expect(outside).not.toContain('Leave The Grind')
})

it('offers only what the turns they have left can bring', () => {
  const last = { left: 1 }
  const free = player({ finances: { passive: 2000, income: 4000, expenses: 1000, cashflow: 3000 } })
  const ready = player({ ring: 'outer', cash: 9_000_000, stamps: stamps(8) })
  const seats = (me: Player, played: boolean) => ({ players: played ? [me, buyer] : [buyer, me], closing: last })
  for (const me of [free, grinder, ready, saver, { ...saver, fame }]) {
    const page = panel(game(me, seats(me, true)), me)
    expect(page).toContain('1 round left. You have had your last turn.')
    for (const words of ['Leave The Grind', 'Buy Starbonne', 'what you run pay', 'Have a reputation']) expect(page).not.toContain(words)
  }
  const once = (me: Player) => panel(game(me, seats(me, false)), me)
  for (const words of ['You do at the start of your next turn.', 'You have one more turn.']) expect(once(free)).toContain(words)
  expect(once(grinder)).not.toContain('Leave The Grind')
  expect(once(ready)).toContain('You only have to reach it.')
  expect(once(saver)).not.toContain('Buy Starbonne')
  const twoRounds = { closing: { ...last, left: 2 } }
  expect(panel(game(grinder, twoRounds), grinder)).toContain('You need another')
  expect(panel(game(saver, twoRounds), saver)).not.toContain('Buy Starbonne')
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

it('keeps the points of everybody, the flag and the time left in view all game', () => {
  const line = (now: GameState) => flag(now, saver)
  const seats = (now: GameState) => read(<Seats state={now} me={saver} slips={[]} onOpen={() => {}} />)
  const racing = game(saver, { closing: null })
  for (const words of ['You have 15 points, 2nd of 2.', 'The flag is at 75', 'Next 30: your dream needs £2m and 3 more stamps']) expect(line(racing)).toContain(words)
  for (const words of ['Bea 75 points', 'Marlowe 15 points']) expect(seats(racing)).toContain(words)
  expect(line(racing)).not.toContain('Bea')
  expect(line(game(saver, { closing: { left: 2 } }))).toMatch(/Last lap\..*One more turn each after this round\./)
  expect(line(game(saver, { closing: { left: 1 } }))).toContain('Last turns')
  expect(line(state([saver]))).toBe('')
})

it('says who won, and that it is safe, while the table plays on', () => {
  const { scores } = game(saver)
  const now = game(saver, { encore: { rounds: 3 }, scores: undefined, closing: null, result: { winnerIds: ['bea'], scores: scores!, decided: 'dream', loose: [], epilogues: [] } })
  expect(flag(now, saver)).toContain('Bea wins. The result is safe. See the podium.')
})
