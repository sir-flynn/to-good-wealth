import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, expect, it, vi } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { holding, player, race, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'
import { Opening } from './Opening'
import { Cards } from '../table/stages/dealt'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const me = player({ profession: 'Electrician' })
const bea = player({ id: 'bea', name: 'Bea' })
const words = (table: GameState, who: Player, read: boolean | null = false) =>
  renderToStaticMarkup(
    <Opening value={read === null ? null : { read, carryOn: () => {} }}><ActionPanel state={table} me={who} moving={false} /></Opening>,
  ).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

it('begins with the job, the pay, the dream and who goes first', () => {
  const page = words(state([bea, me], { phase: 'roll', turnId: 'bea' }), me)
  for (const part of ['You are an electrician', '£2,000 a month', '£1,000 a month', 'Starbonne', 'Bea, drawn at random', 'Carry on']) expect(page).toContain(part)
  expect(words(state([me, bea], { phase: 'roll' }), me)).toContain('You, drawn at random')
  expect(words(state([me, bea], { phase: 'roll' }), player({ profession: 'GP' }))).toContain('You are a GP')
})

it('says what somebody begins with, and that it is not for sale yet', () => {
  const mine = player({ holdings: [holding({ name: 'A flat', tied: true }), holding({ id: 'b', name: 'A cafe', tied: true })] })
  expect(words(state([mine, bea], { phase: 'roll', race: race() }), mine)).toContain('You begin with A flat and A cafe, which you cannot sell in the first five rounds.')
})

it('is read once, and never stands in the way of a card or comes back later', () => {
  const mine = state([me, bea], { phase: 'roll' })
  for (const page of [words(mine, me, true), words(mine, me, null), words({ ...mine, turnNo: 3 }, me), words({ ...mine, phase: 'choose' }, me)]) {
    expect(page).not.toContain('drawn at random')
  }
})
