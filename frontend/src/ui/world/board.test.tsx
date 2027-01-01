import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import type { Player, Row, World } from '../../net/protocol'
import { useBoard } from '../../scene/store'
import { BayButton } from '../common/BayButton'
import { player, state } from '../logic/testState'
import { RowDialog } from '../rows/RowDialog'
import { RowLine } from '../rows/RowLine'
import { TownBar } from '../towns/TownBar'
import { WorldDialog } from './WorldDialog'
import { WorldLine } from './WorldLine'

const kept = vi.hoisted(() => {
  const kept = new Map<string, string>()
  globalThis.matchMedia = ((asked: string) => ({ matches: asked.includes('960px'), /* a laptop */ addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
  globalThis.sessionStorage = { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) } as unknown as Storage
  return kept
})

const SECRET = 'NOBODY-ELSE'
const markup = (node: ReactNode) => renderToStaticMarkup(node)
/** Another player, with a marked word in all that is nobody else's. */
const bea = {
  ...player({ id: 'bea', name: 'Bea' }), loans: [{ id: SECRET, name: SECRET, balance: 1, payment: 1 }], cashMoves: [{ change: 1, why: SECRET }], hobbyNews: SECRET, ministry: { news: { title: SECRET, body: SECRET } },
  taxes: { news: { title: SECRET, body: SECRET } }, vat: { news: { title: SECRET, body: SECRET } }, missed: { offers: [SECRET] }, letters: SECRET, secrets: [SECRET],
} as unknown as Player
const me = player({ id: 'me', name: 'Ada' })
const sea = { id: 'sea', title: 'The Narrow Sea', body: 'It is shut.', phase: 'on', left: 2, dreamOff: 15, lines: [{ playerId: 'bea', cost: 9000, why: 'you own a hotel' }] } as World
const jars = { id: 'r', story: 'breakfast', here: 'Quorrow', other: 'Perrimund', phase: 'papers', title: 'Jars', body: 'They marched.', left: 2, lines: [{ playerId: 'bea', answer: 'Wait' }] } as unknown as Row
const table = state([me, bea], { world: sea, row: jars })
const board = useBoard.getInitialState() // drawn as text, a store is as it was at first
const before = { ...board }
afterEach(() => { Object.assign(board, before); kept.clear() })

it('tells nothing that only its player knows, in the papers, at a town or in the board in lines', () => {
  Object.assign(board, { picture: 'failed', cover: { top: 92, right: 0, bottom: 234, left: 0 } })
  const all = [<WorldDialog state={table} me={me} onClose={() => {}} />, <RowDialog state={table} onClose={() => {}} />, <WorldLine state={table} open={() => {}} />, <RowLine state={table} open={() => {}} />, <TownBar players={table.players} myId="me" />]
  for (const one of all) {
    expect(markup(one)).not.toBe('')
    expect(markup(one)).not.toContain(SECRET)
  }
})

it('marks a headline until the paper has been opened, and again when there is other news in it', () => {
  const line = (world: World) => markup(<WorldLine state={{ ...table, world }} open={() => {}} />)
  expect(line(sea)).toContain('aria-label="New"')
  kept.set('tgw-paper-world', `${table.code} sea on`)
  expect(line(sea)).not.toContain('aria-label="New"')
  expect(line({ ...sea, phase: 'coming' })).toContain('aria-label="New"')
})

it('has the board in lines, and no way to look round, when there is no picture of it', () => {
  const both = () => markup(<><TownBar players={table.players} myId="me" /><BayButton /></>)
  expect(both()).toContain('See the whole bay')
  Object.assign(board, { picture: 'failed', cover: { top: 92, right: 0, bottom: 234, left: 0 } })
  expect(both()).toContain('The board, without its picture')
  expect(both()).not.toContain('<button')
  Object.assign(board, { cover: { top: 56, right: 0, bottom: 640, left: 0 } }) // a card has the board's room
  expect(both()).toBe('')
})
