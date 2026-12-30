import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Closing, GameState, Player } from '../../net/protocol'
import { CardActions } from '../card/CardActions'
import { announcement } from '../logic/announcement'
import { callFor } from '../logic/call'
import { mayCallTime } from '../logic/calling'
import { cardMoves } from '../logic/cardMoves'
import { doorWords } from '../logic/door'
import { card, player, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const me = player()
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const table = (patch: Partial<GameState> = {}, who: Player = me) => state([who, bea], { phase: 'roll', ...patch })
const panel = (now: GameState, who = me) => words(<ActionPanel state={now} me={who} moving={false} />)
const worth = { freedom: 20, walk: 10, stamp: 3, reputation: 40, keptEach: 25_000, keptMost: 30 }

describe('calling time', () => {
  it('is there to ask for on a turn, but not again so soon, nor once the end is in sight', () => {
    expect(panel(table())).toContain('Call time')
    expect(panel(table({ turnId: 'bea' }))).not.toContain('Call time')
    expect(mayCallTime(table({ callIn: 3 }))).toBeNull()
    expect(mayCallTime(table({ closing: { left: 4 } }))).toBeNull()
    expect(mayCallTime(table({ encore: { rounds: 0 } }))).toBeNull()
    expect(panel(table({ closing: { left: 4, skip: true } }))).toContain('Go straight to the end')
  })
  it('puts the question to everybody, whoever has the turn', () => {
    const asked = table({ turnId: 'bea', call: { byId: 'bea', yes: ['bea'], waiting: ['me'] } })
    for (const part of ['Bea would like to call time: this round, then six more.', 'Agree', 'Play on']) expect(panel(asked)).toContain(part)
    expect(callFor(asked, 'me', false)?.title).toBe('Call time?')
    expect(callFor(asked, 'bea', false)?.title).toBe('Your turn')
    expect(announcement(asked, 'me')).toContain('call time')
    const mine = { byId: 'bea', yes: ['bea'], waiting: ['me'] }
    const read = announcement(table({ call: mine }), 'me')
    for (const part of ['Your turn. Roll to move.', 'Bea would like to call time']) expect(read).toContain(part)
    expect(announcement(table({ call: mine, phase: 'card', card: card({ title: 'A new boiler' }) }), 'me')).toContain('You landed on A new boiler.')
    expect(announcement(table({ call: mine, pause: { byId: 'bea', on: true, yes: [], waiting: [], until: 0 } as unknown as GameState['pause'] }), 'me')).toBe('The game is paused.')
    const waiting = table({ call: { byId: 'me', yes: ['me'], waiting: ['bea'] } })
    expect(panel(waiting)).toContain('Waiting for Bea to say whether to call time')
    expect(panel(waiting)).not.toContain('Agree')
  })
  it('explains every kind of point when it begins the countdown', () => {
    const closing: Closing = { left: 7, total: 7, why: 'called', worth }
    const scores = [{ playerId: 'bea', name: 'Bea', freedom: 20, dream: 0, dreamWorth: 60, stamps: 3, reputation: 0, kept: 4, total: 27 }, { playerId: 'me', name: 'Marlowe', freedom: 0, dream: 0, dreamWorth: 60, stamps: 0, reputation: 0, total: 0 }]
    const page = panel(table({ closing, scores }))
    for (const part of ['Time has been called', '0 points so far, 2nd of 2.', '20 for leaving The Grind', '10 for walking out instead', '3 for each new stamp', '60 for a dream', '1 for each £25,000 a payday from things you own, up to 30', '7 rounds left']) expect(page).toContain(part)
  })
})

describe('the open door', () => {
  const closing: Closing = { left: 4, door: true, worth }
  it('is one of the things to settle before a roll', () => {
    expect(panel(table({ closing }))).toContain('The door is open')
    const out = player({ ring: 'outer' })
    expect(panel(table({ closing }, out), out)).not.toContain('The door is open')
  })
  it('says what going brings, and what staying could', () => {
    const { go, stay } = doorWords(table({ closing }), me)
    expect(go).toContain('10 points')
    expect(go).toContain('£100,000')
    expect(stay).toContain('20 points, and 40 for reputation, if you earn your way out. You need another £1,001 a month.')
    expect(doorWords(table({ closing: { ...closing, left: 1 } }), me).stay).toContain('your last turn')
    expect(doorWords(table({ closing: { ...closing, left: 2 } }), player({ skipTurns: 1 })).stay).toContain('your last turn')
    expect(doorWords(table({ closing }), player({ finances: { passive: 3000, income: 0, expenses: 4000, cashflow: 0 } })).go).toContain('£300,000')
  })
})

describe('the open door, for somebody who has earned their way out', () => {
  const closing: Closing = { left: 4, door: true, worth }
  const free = player({ finances: { passive: 1100, income: 3100, expenses: 1000, cashflow: 2100 } })
  it('says that they leave on their next turn, for all the points', () => {
    const { stay } = doorWords(table({ closing }, free), free)
    expect(stay).toContain('20 points, and 40 for reputation. You have already earned your way out')
    expect(stay).not.toContain('You need')
    expect(doorWords(table({ closing: { ...closing, left: 1 } }, free), free).stay).toContain('No points')
  })
})

describe('the last choice', () => {
  const last = card({ kind: 'last', title: 'What becomes of it all?', body: 'That was your last turn.' })
  it('has three ways to leave it, and can always be left running', () => {
    const now = state([me], { card: last })
    const page = words(<CardActions card={last} state={now} me={me} moves={cardMoves(last, now, me)} act={() => {}} busy={false} />)
    for (const part of ['Keep it running', 'Hand it on', 'Give it away']) expect(page).toContain(part)
  })
  it('is not read to the others as if it were theirs', () => {
    const page = panel(state([me, bea], { card: last, turnId: 'bea', waiting: ['bea'] }))
    expect(page).toContain('That was the last turn Bea has.')
    expect(page).not.toContain('your last turn')
  })
})

describe('playing on', () => {
  const encore = { rounds: 10, postcard: 'A postcard from Bea.' }
  it('shows a postcard, and lets only the host stop', () => {
    expect(panel(table({ encore }))).toContain('A postcard from Bea.')
    expect(panel(table({ encore }))).toContain('Stop here')
    expect(panel(table({ encore, hostId: 'bea' }))).not.toContain('Stop here')
    expect(panel(table({ encore: { ...encore, rounds: 11 } }))).toContain('Life goes on: 11 rounds since the end.')
  })
  it('lets somebody who sat out join in', () => {
    const resting = player({ resting: true })
    expect(panel(table({ encore, turnId: 'bea' }, resting), resting)).toContain('Join in')
  })
})
