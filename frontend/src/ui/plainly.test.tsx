import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Card, Listing } from '../net/protocol'
import { DreamNote } from './card/DreamNote'
import { HaggleOffer } from './haggling/HaggleOffer'
import { InvestorReports } from './investor/InvestorReports'
import { missedNews } from './logic/away'
import { card, dream, player, stamps, state } from './logic/testState'
import { DreamOpened } from './dream/DreamOpened'
import { Headlines } from './money/Headlines'
import { MoneyButton } from './money/MoneyButton'
import { PricedAnswers } from './relying/PricedAnswers'
import { EscapeNote } from './turn/EscapeNote'

// Things that players of the first evenings did not know, and that the page now tells them.

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const idle = { act: () => {}, busy: false }
const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1')

it('says that a low price is no safer, and how a share can end, without the odds', () => {
  const company: Listing = { id: 'a', name: 'Thrupple', about: '', price: 20, reports: [{ title: 'Fine', body: '', price: 20, sales: 5, runway: 9, bosses: 0 }] }
  const page = words(<InvestorReports state={state([player()], { phase: 'roll', companies: [company] })} me={player()} onClose={() => {}} />)
  expect(page).toContain('A lower price does not make a company safer. Its figures tell you that.')
  expect(page).toContain('At best, a share ends at two or three times its last price. At worst, it ends at nothing.')
  expect(page).not.toMatch(/\d% (chance|of the time)/)
})

it('says what an answer leaves in cash, where it can be paid for', () => {
  const answers = (kind: Card['kind']) => words(<PricedAnswers card={card({ kind, publicity: { answers: ['All of it', 'Half', 'Nothing'], costs: [900, 400, 0] } })} costs={[900, 400, 0]} me={player({ cash: 1000 })} {...idle} />)
  for (const kind of ['problem', 'letter'] as const) {
    expect(answers(kind)).toContain('£900, leaves you £100')
    expect(answers(kind)).toContain('£400, leaves you £600')
    expect(answers(kind)).toMatch(/Nothing[ .,]+Free/)
  }
  const poor = words(<PricedAnswers card={card({ kind: 'problem', publicity: { answers: ['All of it', 'Nothing'], costs: [900, 0] } })} costs={[900, 0]} me={player({ cash: 100 })} {...idle} />)
  expect(poor).toContain('£900, £800 short')
  expect(poor).not.toContain('leaves')
})

it('says what net worth is not for, and leads with the payday in The Good Life', () => {
  const page = (ring: 'inner' | 'outer') => words(<Headlines state={state([player({ ring })])} me={player({ ring })} onShowDream={() => {}} />)
  expect(page('inner')).toMatch(/Net worth.*Cash.*Left each payday/)
  expect(page('outer')).toMatch(/Left each payday.*Cash.*Net worth/)
})

const STOPS = 'Once you have the money and the stamps, you stop at your dream even if you would roll past.'

it('promises that nobody rolls past a dream they can buy', () => {
  const note = (patch = {}, pos = 4) => {
    const me = player({ ring: 'outer', pos, ...patch })
    return words(<DreamNote card={card({ kind: 'dream' })} state={state([me])} me={me} />)
  }
  expect(note()).toContain(STOPS)
  expect(note({}, 5)).toContain(STOPS)
  expect(note({ cash: dream.price, stamps: stamps(dream.stamps) })).not.toContain(STOPS)
  expect(note({ reserved: 700_000 })).not.toContain(STOPS) // it can be bought from anywhere
  expect(words(<EscapeNote me={player({ ring: 'outer' })} />)).toContain(STOPS)
})

it('makes buying and offering look alike, whatever somebody has done before', () => {
  const deal = card({ kind: 'property', title: 'Garage', price: 40_000, cost: 2000, mortgage: 38_000, offers: [38_000], seller: 'The van is booked.' })
  const buy = (haggled?: boolean) => {
    const me = player({ haggled })
    return renderToStaticMarkup(<HaggleOffer card={deal} state={state([me], { card: deal })} me={me} {...idle}>{null}</HaggleOffer>)
  }
  expect(buy()).not.toContain('button-primary')
  expect(buy(true)).not.toContain('button-primary') // nor once they have haggled: no answer looks better than another
})

it('tells somebody who was away what moved their cash', () => {
  const away = { turns: 2, offers: [], before: 5000, after: 1700 }
  const reasons = [{ change: -4200, why: 'The boiler' }, { change: 900, why: 'Payday' }]
  expect(missedNews(away, reasons)).toContain('Your cash went from £5,000 to £1,700. Mostly that was The boiler (-£4,200) and Payday (+£900).')
  expect(missedNews({ ...away, after: 5900 }, reasons.slice(1))).toContain('Your cash went from £5,000 to £5,900. That was Payday (+£900).')
  expect(missedNews({ ...away, after: 5000 }, reasons)).toContain('Your cash has not changed.')
})

it('always says how far the dream is in The Good Life, and that it is bought there', () => {
  const at = (patch = {}) => {
    const me = player({ ring: 'outer', pos: 0, ...patch })
    const table = state([me], { phase: 'roll' })
    return [<DreamOpened state={table} me={me} onClose={() => {}} />, <Headlines state={table} me={me} onShowDream={() => {}} />, <MoneyButton state={table} me={me} open={() => {}} />].map(words)
  }
  for (const page of at()) expect(page).toMatch(/4 spaces ahead/i)
  for (const page of at().slice(0, 2)) expect(page).toContain('You buy it there.')
  for (const page of at({ reserved: 700_000 }).slice(0, 2)) expect(page).toContain('You have reserved it')
  for (const page of [at({ ring: 'inner' })[2], at({ dreamTurn: 3 })[2]]) expect(page).not.toContain('spaces ahead')
})
