import { renderToStaticMarkup } from 'react-dom/server'
import type { ReactNode } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Closing, GameState, Player } from '../../net/protocol'
import { announcement } from '../logic/announcement'
import { callFor } from '../logic/call'
import { mayCallTime } from '../logic/calling'
import { card, player, race, score, state } from '../logic/testState'
import { RaceDialog } from '../race/RaceDialog'
import { TheMove } from '../turn/testMove'
import { Cards } from '../table/stages/dealt'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const me = player()
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const table = (patch: Partial<GameState> = {}, who: Player = me) => state([who, bea], { phase: 'roll', ...patch })
const panel = (now: GameState, who = me) => words(<TheMove state={now} me={who} />)

describe('calling time', () => {
  it('is there to ask for on a turn, but not again so soon, nor once the end is in sight', () => {
    const flag = (now: GameState) => words(<RaceDialog state={{ ...now, race: race() }} me={me} onClose={() => {}} />) // behind it, as a calm turn has nothing by the dice
    expect(flag(table())).toContain('Finish early')
    expect(flag(table({ turnId: 'bea' }))).not.toContain('Finish early')
    expect(mayCallTime(table({ callIn: 3 }))).toBeNull()
    expect(mayCallTime(table({ closing: { left: 4 } }))).toBeNull()
    expect(mayCallTime(table({ encore: { rounds: 0 } }))).toBeNull()
    expect(flag(table({ closing: { left: 4, skip: true } }))).toContain('Go straight to the end')
  })
  it('puts the question to everybody, whoever has the turn', () => {
    const asked = table({ turnId: 'bea', call: { byId: 'bea', yes: ['bea'], waiting: ['me'] } })
    for (const part of ['Bea asks whether to finish early: this round, and then one last turn each. The most points wins.', 'Agree', 'Play on']) expect(panel(asked)).toContain(part)
    expect(callFor(asked, 'me', false)?.title).toBe('Finish early?')
    expect(callFor(asked, 'bea', false)?.title).toBe('Your turn')
    expect(announcement(asked, 'me')).toContain('finish early')
    const mine = { byId: 'bea', yes: ['bea'], waiting: ['me'] }
    const read = announcement(table({ call: mine }), 'me')
    for (const part of ['Your turn. Roll to move.', 'Bea asks whether to finish early']) expect(read).toContain(part)
    expect(announcement(table({ call: mine, phase: 'card', card: card({ title: 'A new boiler' }) }), 'me')).toContain('You landed on A new boiler.')
    expect(announcement(table({ call: mine, pause: { byId: 'bea', on: true, yes: [], waiting: [], until: 0 } as unknown as GameState['pause'] }), 'me')).toBe('The game is paused.')
    const waiting = table({ call: { byId: 'me', yes: ['me'], waiting: ['bea'] } })
    expect(panel(waiting)).toContain('Shall we finish early? Waiting for Bea.')
    expect(panel(waiting)).not.toContain('Agree')
    expect(renderToStaticMarkup(<TheMove state={waiting} me={me} />).split('Calling time')[1].split('</div>')[0]).not.toContain('<button')
  })
  it('says how many have agreed so far', () => {
    const cal = player({ id: 'cal', name: 'Cal' })
    const now = { ...state([me, bea, cal, player({ id: 'bot', bot: true })], { phase: 'roll' }), call: { byId: 'bea', yes: ['bea', 'cal'], waiting: ['me'] } }
    expect(panel(now)).toContain('1 of 2 has agreed.')
  })
  it('explains every kind of point when it calls the last lap', () => {
    const closing: Closing = { left: 2, total: 2, why: 'called' }
    const scores = [score('bea', 'Bea', { freedom: 10, kept: 5, total: 15 }), score('me', 'Marlowe')]
    const page = panel(table({ race: race(), closing, scores }))
    for (const part of ['Time has been called', '0 points so far, 2nd of 2.', '10 Leave The Grind.', 'Whatever you pay for on your last turn still counts. Cash in hand does not.', '2 rounds left']) expect(page).toContain(part)
    expect(page).not.toContain('stamp')
    const flag = { ...closing, why: 'flag' as const, firstId: 'bea', aloneId: 'me' }
    const reached = panel(table({ race: race(), closing: flag, scores }))
    for (const part of ['Bea reached the flag', 'The last lap begins. They have 15 points.', 'then you have the last one alone, with two turns']) expect(reached).toContain(part)
    expect(panel(table({ race: race(), closing: { ...flag, firstId: 'me', aloneId: 'bea' }, scores }))).toContain('then Bea has the last one alone, with two turns')
    const satOut = panel(table({ race: race(), closing: { ...flag, left: 1, firstId: 'me', aloneId: 'bea' }, scores }))
    for (const part of ['Now Bea has the last one alone, with two turns and an extra payday.', 'You have had your last turn. Whatever you paid for on it still counts.']) expect(satOut).toContain(part)
    expect(panel(table({ race: race(), closing: { ...flag, aloneId: undefined }, scores }))).toContain('then everybody has one more turn')
    expect(panel(table({ race: race(), closing: { ...flag, why: 'late', firstId: undefined }, scores }))).toContain('It has been a long evening.')
  })
})

describe('the last choice', () => {
  const last = card({ kind: 'last', title: 'What becomes of it all?', body: 'That was your last turn.' })
  it('has three ways to leave it, and can always be left running', () => {
    const page = panel(state([me], { card: last }))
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
