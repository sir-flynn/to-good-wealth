import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { player, state } from './logic/testState'
import { MOVED, type SheetTab, sheetTabs } from './logic/sheetTabs'
import { SHEETS } from './OpenedPanel'
import type { PanelName } from './panels'
import { OnTable } from './table/onTable'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const ALL: Record<SheetTab, true> = { Accounts: true, 'Your dream': true, Cash: true, Borrowing: true, 'Pension and cover': true, Reputation: true, 'Looking back': true, 'Counting on you': true, Partner: true, 'In court': true }
const fame = { reputation: 50, style: 'builder' as const, name: 'The builder', about: '', why: '', since: 1, past: [] }
const relying = [{ group: 'staff' as const, name: 'Your staff', size: 1, why: 'you hired them' }]
const partner = { name: 'Ada', job: 'Vet', status: 'seeing' as const, since: 1, clues: [], wedding: 100 }
const grounds = [{ id: 'g', kind: 'works' as const, byId: 'bea', what: 'Noise', harm: 1, left: 1, seen: '', fee: 1, win: 1, lose: 1 }]
const inner = player({ cashMoves: [{ change: 1, why: 'Payday' }], relying, partner })
const outer = player({ ...inner, ring: 'outer', fame, grounds, dreamTurn: 1, dreamLife: { paydays: 2, did: [], soon: [] } })
const table = state([outer, player({ id: 'bea', name: 'Bea' })])

const before = { ...MOVED }
afterEach(() => { for (const tab of Object.keys(ALL) as SheetTab[]) delete MOVED[tab]; Object.assign(MOVED, before) })

const draw = (node: ReactNode, onTable: boolean) => renderToStaticMarkup(<OnTable value={onTable}>{node}</OnTable>)
const open = (name: PanelName, onTable: boolean, me = outer) => { const Sheet = SHEETS[name]; return draw(<Sheet state={table} me={me} onClose={() => {}} />, onTable) }

it('keeps every part of the balance sheet in the old frame, whatever has moved', () => {
  const all = new Set([...sheetTabs(inner, table), ...sheetTabs(outer, table)])
  Object.assign(MOVED, { 'Your dream': 'dream', Reputation: 'plate' })
  expect(new Set([...sheetTabs(inner, table), ...sheetTabs(outer, table)])).toEqual(all)
  expect(sheetTabs(outer, table, true)).not.toContain('Reputation')
  expect(sheetTabs(outer, table, true)).toContain('Accounts')
})

it('has every part in one place and only one on the table: the sheet that took it over, or else the balance sheet', () => {
  for (const tab of Object.keys(ALL) as SheetTab[]) {
    const [home, me] = [MOVED[tab], sheetTabs(outer, table).includes(tab) ? outer : inner]
    const inBook = sheetTabs(me, table, true).includes(tab)
    expect(inBook, `${tab}, with a home of its own: ${home ?? 'none'}`).toBe(home === undefined && sheetTabs(me, table).includes(tab))
    if (home) expect(open(home, true, me), `${home} still opens the balance sheet`).not.toContain('Your balance sheet')
  }
})

it.each(Object.keys(SHEETS).filter((name) => name !== 'world' && name !== 'row') as PanelName[])('opens one sheet by the name of %s, in both frames', (name) => {
  for (const onTable of [false, true]) expect(open(name, onTable).match(/<dialog/g)).toHaveLength(1)
})
