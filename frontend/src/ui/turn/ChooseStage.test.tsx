import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import bigDeals from '../../../../backend/internal/game/content/big_deals.json'
import smallDeals from '../../../../backend/internal/game/content/small_deals.json'
import { player, state } from '../logic/testState'
import { ChooseStage, DEPOSITS } from './ChooseStage'

const me = player({ cash: 4300 })
const words = (table = state([me], { phase: 'choose' })) =>
  renderToStaticMarkup(<ChooseStage state={table} myId="me" act={() => {}} busy={false} />).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')

it('says what each pack asks for, as the cards do', () => {
  for (const [size, deals] of [['small', smallDeals], ['big', bigDeals]] as const) {
    const deposits = deals.flatMap((deal) => ('down' in deal && deal.down ? [deal.down] : []))
    expect([Math.min(...deposits), Math.max(...deposits)]).toEqual(DEPOSITS[size])
  }
  expect(words()).toContain('£16,500 to £92,500 up front')
})

it('puts what a player could pay beside the packs, before they choose', () => {
  expect(words()).toMatch(/You have £4,300, and the bank would lend you £[\d,]+\./)
})

it('does not count on a bank that no longer lends', () => {
  const closing = { left: 1 } as NonNullable<ReturnType<typeof state>['closing']>
  expect(words(state([me], { phase: 'choose', closing }))).toContain('You have £4,300.')
  const stretched = player({ cash: 900, finances: { ...me.finances, cashflow: -50 } })
  expect(words(state([stretched], { phase: 'choose' }))).toContain('You have £900.')
})
