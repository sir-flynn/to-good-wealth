import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, expect, it, vi } from 'vitest'
import { player, state } from './logic/testState'
import { SHEETS } from './OpenedPanel'
import { fetchSheets } from './table/sheets/later'
import type { PanelName } from './panels'

beforeAll(fetchSheets) // which a game does soon after it opens

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const fame = { reputation: 50, style: 'builder' as const, name: 'The builder', about: '', why: '', since: 1, past: [] }
const relying = [{ group: 'staff' as const, name: 'Your staff', size: 1, why: 'you hired them' }]
const partner = { name: 'Ada', job: 'Vet', status: 'seeing' as const, since: 1, clues: [], wedding: 100 }
const grounds = [{ id: 'g', kind: 'works' as const, byId: 'bea', what: 'Noise', harm: 1, left: 1, seen: '', fee: 1, win: 1, lose: 1 }]
const pension = { rate: 0, pot: 0, own: 0, employer: 0, years: 0, growth: 0 }
const inner = player({ cashMoves: [{ change: 1, why: 'The boiler' }], relying, partner, pension })
const outer = player({ ...inner, ring: 'outer', pension: { ...pension, sooner: 900 }, fame, grounds, dreamTurn: 1, dreamLife: { paydays: 2, did: [], soon: [] } })
const table = state([outer, player({ id: 'bea', name: 'Bea' })])

const open = (name: PanelName, me = outer) => { const Sheet = SHEETS[name]; return renderToStaticMarkup(<Sheet state={table} me={me} onClose={() => {}} />) }

/** What only its home says of each part, and the sheet that it is in. */
const HOMES: [string, PanelName, RegExp, typeof inner?][] = [
  ['the accounts', 'statement', />Net worth</], ['cash', 'statement', /The boiler/], ['borrowing', 'statement', />Borrowing</, inner], ['the pension', 'statement', />Pension</, inner], ['cover', 'statement', />Cover</, inner],
  ['looking back', 'statement', />Looking back</], ['a partner', 'statement', />You and Ada</],
  ['the dream', 'dream', /What it has done/], ['a reputation', 'plate', /What moves it/], ['the court', 'plate', />In court</], ['who counts on them', 'plate', />Who counts on you</],
]

it.each(HOMES)('has %s in one place and only one', (_, home, words, me = outer) => {
  expect(open(home, me)).toMatch(words)
  for (const other of ['statement', 'dream', 'plate', 'passport', 'investor', 'race', 'table', 'letters'] as PanelName[]) if (other !== home) expect(open(other, me), other).not.toMatch(words)
})

it.each(Object.keys(SHEETS).filter((name) => name !== 'world' && name !== 'row') as PanelName[])('opens one sheet by the name of %s', (name) => {
  expect(open(name).match(/<dialog/g)).toHaveLength(1)
})
