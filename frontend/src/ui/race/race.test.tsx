import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, expect, it, vi } from 'vitest'
import type { GameState, Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { holding, player, race, score, state } from '../logic/testState'
import { WatchStage } from '../turn/WatchStage'
import { ActionPanel } from '../turn/ActionPanel'
import { Ended } from '../over/Ended'
import { RaceDialog } from './RaceDialog'
import { Cards } from '../table/stages/dealt'
import { LastBuys } from './LastBuys'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
const bea = player({ id: 'bea', name: 'Bea' })
const table = (me: Player, patch: Partial<GameState> = {}) =>
  state([me, bea], { phase: 'roll', race: race(), scores: [score('bea', 'Bea', { freedom: 10, kept: 5, total: 15 }), score('me', 'Marlowe')], ...patch })
const panel = (me: Player, patch: Partial<GameState>) => words(<ActionPanel state={table(me, patch)} me={me} moving={false} />)

it('has a sheet with where all the points came from, and what the next ones need', () => {
  const me = player()
  const sheet = words(<RaceDialog state={table(me)} me={me} onClose={() => {}} />)
  for (const part of ['The race', 'The first to 75 calls the last lap', 'Bea 1st 15 Freedom 10, Business and property 5.', 'Marlowe (you) 2nd 0 What you own covers 0% of what you spend.', 'Striped points can still be lost.', 'Where your next points are 10 Leave The Grind.']) expect(sheet).toContain(part)
  const out = player({ ring: 'outer' })
  expect(words(<RaceDialog state={table(out)} me={out} onClose={() => {}} />)).toContain('Marlowe (you) 2nd 0 No points yet.')
})

it('lists only for its owner what may come out, without a figure', () => {
  const me = player()
  const sheet = () => words(<RaceDialog state={table(me)} me={me} onClose={() => {}} />)
  expect(sheet()).not.toContain('What may come out')
  Object.assign(useGame.getInitialState(), { mine: { secrets: [{ kind: 'scheme', title: 'A quiet island' }] } as Mine })
  expect(sheet()).toContain('Only you can see this. Each of these may cost you points at the end. You joined: A quiet island')
  Object.assign(useGame.getInitialState(), { mine: null })
})

it('shows the podium in that sheet while the table plays on', () => {
  const me = player()
  const scores = [score('bea', 'Bea', { total: 80 }), score('me', 'Marlowe', { total: 40 })]
  const result = { winnerIds: ['bea'], scores, decided: 'kept' as const, loose: [], epilogues: [], places: [{ playerId: 'bea', place: 1, by: 'kept' as const }, { playerId: 'me', place: 2, by: 'freedom' as const }] }
  expect(words(<RaceDialog state={table(me, { encore: { rounds: 2 }, result })} me={me} onClose={() => {}} />)).toContain('How it ended')
  expect(words(<Ended state={table(me, { encore: { rounds: 2 }, result })} myId={me.id} />)).toMatch(/Bea 80 points.*You 40 points.*What they run did most for them.*Marlowe \(you\)/)
})

it('explains a second turn to whoever has it, and to whoever is watching', () => {
  const me = player()
  const again = { race: race({ second: true }) }
  expect(panel(me, again)).toContain('You go again: this is your second turn of the round. Once somebody has left The Grind')
  expect(words(<WatchStage state={table(me, { ...again, turnId: 'bea' })} me={me} />)).toContain('Bea goes again, to catch up.')
  expect(panel(me, {})).not.toContain('second turn')
})

it('lists on a last turn what cash can still bring', () => {
  const list = (me: Player, patch: Partial<GameState>) => words(<LastBuys state={table(me, patch)} me={me} />)
  const me = player({ ring: 'outer', cash: 100_000, holdings: [holding({ kind: 'business', name: 'The bakery', ways: [{ cost: 90_000, adds: 20_000, risk: 0 }] })] })
  const last = { closing: { left: 1, total: 2 }, scores: [score('me', 'Marlowe', { pays: 170_000 }), score('bea', 'Bea')] }
  expect(list(me, last)).toContain('£90k can still bring you 5 points.')
  expect(list(me, last)).toMatch(/The bakery\. [A-Z][a-z ]+ for £90k\. \+5/)
  expect(list({ ...me, holdings: [] }, last)).toContain('Cash brings no points, and there is nothing left to do to what you own.')
  expect(list({ ...me, cash: 10 }, last)).toContain('Cash brings no points, and nothing you own can be made bigger with as much as you have.')
  expect(list(me, { ...last, closing: { left: 2, total: 2 } })).not.toContain('can still bring')
})
