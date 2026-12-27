import type { ReactElement, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { GameState, Player, Remortgage } from '../../net/protocol'
import { CardStage } from '../card/CardStage'
import { SaleItem } from '../card/SaleItem'
import { Button } from '../common/Button'
import { card, holding, player, state } from '../logic/testState'
import { Borrowing } from '../money/Borrowing'
import { bankOpen } from '../logic/loans'
import { Quotes } from './Quotes'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const idle = { act: () => {}, busy: false }
const markup = (node: ReactNode) => renderToStaticMarkup(node).replace(/&#x27;/g, "'")
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const buttons = (html: string) => [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map(([, inside]) => words(inside).trim())

const home: Remortgage = {
  id: 'home', name: 'Your home', worth: 100_000, owed: 80_000, limit: 90,
  quotes: [{ amount: 5000, fee: 3400, cash: 1600, monthly: 25, owed: 85_000 }, { amount: 10_000, fee: 3600, cash: 6400, monthly: 50, owed: 90_000 }],
}
const flat: Remortgage = { id: 'h', name: 'Flat', worth: 150_000, owed: 90_000, limit: 80, quotes: [{ amount: 30_000, fee: 4800, cash: 25_200, monthly: 200, owed: 120_000 }] }
const refused = (from: Remortgage, why: string): Remortgage => ({ ...from, quotes: [], why })

const tab = (me: Player, patch: Partial<GameState> = {}) => {
  const now = state([me], { phase: 'roll', ...patch })
  return markup(<Borrowing state={now} me={me} canBank={bankOpen(now, me)} {...idle} />)
}

describe('remortgaging a home', () => {
  it('offers each amount with its fee, what it costs each month and what is owed after', () => {
    const html = tab(player({ remortgages: [home] }))
    expect(buttons(html)).toContain('Take £1,600 after a £3,400 fee £25 more to pay each month, at today\'s rate. You would owe £85,000.')
    expect(buttons(html)).toContain('Take £6,400 after a £3,600 fee £50 more to pay each month, at today\'s rate. You would owe £90,000.')
    for (const said of ['4% of the whole new mortgage', 'Your home £100,000', 'Bank lends up to 90% £90,000', 'Leaving The Grind gets further away', 'marks your credit score down']) expect(words(html)).toContain(said)
  })

  it('says why there is nothing on offer, on anybody\'s turn', () => {
    const me = player({ remortgages: [refused(home, 'What you owe already leaves too little room.')] })
    for (const turnId of ['me', 'bea']) {
      const html = tab(me, { turnId })
      expect(words(html)).toContain('What you owe already leaves too little room.')
      expect(words(html)).not.toMatch(/Take £|fee/)
    }
  })

  it('waits for the player\'s own turn, and says what it would bring', () => {
    const html = tab(player({ remortgages: [home] }), { turnId: 'bea' })
    expect(words(html)).toContain('Up to £6,400, after a £3,600 fee, on your own turn.')
    expect(words(html)).not.toContain('Take £')
  })

  it('says when a property could have its turn, and nothing to somebody with neither', () => {
    expect(words(tab(player({ remortgages: [refused(flat, 'Later.')] })))).toContain('when your own turn brings a buyer for one like it')
    expect(words(tab(player({ remortgages: [home] })))).not.toContain('a property you bought')
    expect(words(tab(player()))).not.toMatch(/remortgage/i)
  })
})

it('warns somebody who is about to leave The Grind that it would keep them there', () => {
  const quotes = (me: Player, remortgage: Remortgage) => markup(<Quotes remortgage={remortgage} me={me} busy={false} onTake={() => {}} />)
  const free = (passive: number) => player({ finances: { passive, income: 2000 + passive, expenses: 1000, cashflow: 1000 + passive } })
  const warned = (html: string) => buttons(html).map((said) => said.includes('no longer leave The Grind'))
  expect(warned(quotes(free(1030), home))).toEqual([false, true])
  expect(warned(quotes(free(1200), flat))).toEqual([true])
  expect(warned(quotes(free(1201), flat))).toEqual([false])
  expect(warned(quotes(free(900), flat))).toEqual([false])
})

it('hands over the quote on the button that was pressed', () => {
  type Element = ReactElement<{ children?: ReactNode; onClick?: () => void }>
  const pressable = (node: ReactNode): Element[] => {
    if (Array.isArray(node)) return node.flatMap(pressable)
    if (!node || typeof node !== 'object' || !('props' in node)) return []
    const element = node as Element
    return element.type === Button ? [element] : pressable(element.props.children)
  }
  const onTake = vi.fn()
  pressable(Quotes({ remortgage: home, me: player(), busy: false, onTake })).forEach(({ props }) => props.onClick?.())
  expect(onTake.mock.calls).toEqual(home.quotes.map((quote) => [quote]))
})

describe('an open offer on a property', () => {
  const opened = (remortgage: Remortgage, cashflow = 200) => {
    const mine = holding({ cashflow })
    return words(markup(<ul><SaleItem holding={mine} me={player({ holdings: [mine] })} remortgage={remortgage} open goTo={() => {}} nameId="n" {...idle}>{null}</SaleItem></ul>))
  }

  it('names the property, what is owed on it now, and when it is worth it', () => {
    const said = opened(flat)
    for (const part of ['Flat Mortgage now £90,000.', 'You would owe £120,000.', 'only worth it if the cash buys something', 'Selling is what clears this mortgage']) expect(said).toContain(part)
    expect(said).not.toContain('at today\'s rate')
  })

  it('says what the property would bring in or cost from then on', () => {
    expect(opened(flat, 287)).toContain('It would still bring in £87 a month.')
    expect(opened(flat, 200)).toContain('It would then bring in nothing.')
    expect(opened(flat, 107)).toContain('It would then cost you £93 a month.')
  })

  it('gives only the reason once nothing more is on offer', () => {
    expect(opened(refused(flat, 'Too little room. Try a better score.'))).toMatch(/£90,000\. Too little room\. $/)
  })
})

describe('a buyer for a property', () => {
  const buyer = card({ kind: 'market', class: 'flat', mult: 150, title: 'The new tram stop' })
  const page = (me: Player, patch: Partial<GameState> = {}) => markup(<CardStage card={buyer} state={state([me], { card: buyer, ...patch })} me={me} {...idle} />)

  it('is a choice between selling, borrowing against it and keeping it', () => {
    const html = page(player({ holdings: [holding()], remortgages: [flat] }))
    expect(buttons(html)).toEqual(['Sell for £60,001', 'Keep it and borrow', 'Keep it'])
    expect(html).toContain('aria-expanded="false"')
  })

  it('keeps the choices for each of several apart', () => {
    const holdings = [holding(), holding({ id: 'other', name: 'Another flat' })]
    const html = page(player({ holdings, remortgages: [flat, refused({ ...flat, id: 'other' }, 'Too little room. Try a better score.')] }))
    expect(buttons(html)).toEqual(['Sell for £60,001', 'Borrow', 'Sell for £60,001', 'Keep them'])
    expect(words(html)).toContain('Borrow against it instead? Too little room.')
    expect(words(html)).not.toContain('better score')
    // Buttons with the same words are told apart by the name each one points to.
    const named = [...html.matchAll(/<button[^>]*aria-describedby="([^"]+)"/g)].map(([, id]) => html.split(`id="${id}">`)[1].split('<')[0])
    expect(named).toEqual(['Flat', 'Flat', 'Another flat'])
  })

  it('brings the bank to nobody but the player whose turn it is', () => {
    const html = page(player({ holdings: [holding()], remortgages: [refused(flat, 'It waits for your own turn.')] }), { turnId: 'bea' })
    expect(buttons(html)).toEqual(['Sell for £60,001', 'Keep it'])
    expect(words(html)).not.toContain('The bank')
  })

  it('has nothing to say about a business or a property without a mortgage', () => {
    expect(words(page(player({ holdings: [holding({ mortgage: 0 })], remortgages: [] })))).not.toContain('bank')
  })
})
