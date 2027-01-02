import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Card, GameState, Player } from '../../net/protocol'
import { monthlyGain } from '../logic/cardMoney'
import { MissedNote } from '../turn/MissedNote'

const cafe = { kind: 'business', cashflow: 1500, trade: { turnover: 60_000, customers: 'public', takes: 255 } } as Card
const owner = (registered: boolean) => ({ vat: { turnover: 0, line: 90_000, trades: [], registered } }) as unknown as Player

it('counts what a business would really add to a payday for somebody registered', () => {
  expect(monthlyGain(cafe, owner(true))).toBe(1245)
  expect(monthlyGain(cafe, owner(false))).toBe(1500) // it does arrive, until somebody asks for it
})

it('tells somebody who was away that they were registered, even if nothing else happened', () => {
  const me = { missed: { turns: 0, offers: [], before: 500, after: 500, vat: true } } as unknown as Player
  expect(renderToStaticMarkup(<MissedNote state={{ turnNo: 4 } as GameState} me={me} />)).toContain('registered for VAT')
})
