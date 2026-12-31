import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Closing, GameState, Player } from '../../net/protocol'
import { CardActions } from '../card/CardActions'
import { announcement } from '../logic/announcement'
import { callFor } from '../logic/call'
import { mayCallTime } from '../logic/calling'
import { cardMoves } from '../logic/cardMoves'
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
const worth = { freedom: 10, stamp: 0, reputation: 0 }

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
    for (const part of ['Bea would like to call time: this round, then one more turn each.', 'Agree', 'Play on']) expect(panel(asked)).toContain(part)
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
  it('explains every kind of point when it calls the last lap', () => {
    const closing: Closing = { left: 2, total: 2, why: 'called', worth }
    const scores = [{ playerId: 'bea', name: 'Bea', freedom: 10, dream: 0, dreamWorth: 30, stamps: 0, reputation: 0, kept: 5, total: 15 }, { playerId: 'me', name: 'Marlowe', freedom: 0, dream: 0, dreamWorth: 30, stamps: 0, reputation: 0, total: 0 }]
    const page = panel(table({ closing, scores }))
    for (const part of ['Time has been called', '0 points so far, 2nd of 2.', '10 for leaving The Grind', '30 for a dream', '2 rounds left']) expect(page).toContain(part)
    expect(page).not.toContain('stamp')
    const reached = panel(table({ closing: { ...closing, why: 'flag', firstId: 'bea' }, scores }))
    for (const part of ['The last lap', 'Bea reached the flag.', 'everybody has one more turn']) expect(reached).toContain(part)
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
