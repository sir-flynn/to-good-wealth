import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Card, GameState, Player } from '../../net/protocol'
import { CardActions } from '../card/CardActions'
import { cardMoves } from '../logic/cardMoves'
import { covers, placesFor, winOf } from '../logic/casino'
import { casino, mending } from '../logic/testLife'
import { card, dream, holding, player, stamps, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const markup = (node: ReactNode) => renderToStaticMarkup(node)
const out = (patch: Partial<Player> = {}) => player({ ring: 'outer', cash: 900_000, outerIncome: 200_000, ...patch })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const panel = (it: Card, me = out(), patch: Partial<GameState> = {}) => markup(<ActionPanel state={state([me, bea], { card: it, ...patch })} me={me} moving={false} />)
const watching = { turnId: 'bea', waiting: ['bea'] }

describe('a card of The Good Life', () => {
  const cards: [string, Partial<Card>][] = [
    ['Leave it', { kind: 'repair', repair: mending }],
    ['Leave it', { kind: 'car', car: mending }],
    ['Walk away', { kind: 'casino', casino: casino({ bets: [], stakes: [100] }) }],
    ['Keep it running', { kind: 'last' }],
  ]
  it.each(cards)('always has a way out: %s', (way, patch) => {
    const me = player()
    const it = card(patch)
    const now = state([me], { card: it })
    expect(markup(<CardActions card={it} state={now} me={me} moves={cardMoves(it, now, me)} act={() => {}} busy={false} />)).toContain(way)
  })
  it('has one even when nothing about it is free', () => {
    expect(words(panel(card({ kind: 'repair', repair: { answers: ['Mend it'], costs: [100] } })))).toContain('Leave it')
  })
})

describe('something to mend', () => {
  const roof = (patch: Partial<Card> = {}) => card({ kind: 'repair', title: 'The roof', body: 'It drips on you.', holdingId: 'h', repair: mending, ...patch })
  const owner = (cash: number) => out({ cash, holdings: [holding({ cashflow: 90_000 })] })

  it('gives every answer its price, and says what is missing', () => {
    const page = words(panel(roof(), owner(50_000)))
    for (const part of ['Flat £90,000 a payday', 'Mend the roof. £80,000, £30,000 short', 'Paint the ceiling. £40,000, leaves you £10,000', 'Leave it. Free']) expect(page).toContain(part)
    expect(page.match(/Leave it/g)).toHaveLength(1)
  })
  it('says how it turned out, and has nothing more to press', () => {
    const outcome = { chosen: 1, result: 'worse' as const, text: 'It rains through the paint.', paid: 40_000 }
    const page = words(panel(roof({ taken: true, repair: { ...mending, outcome } }), owner(50_000)))
    expect(page).toContain('It is run down now, and pays less until it is mended. You chose: paint the ceiling, for £40,000. It rains through the paint. Continue')
    expect(page).not.toMatch(/Bought|Mend the roof|It drips/)
  })
  it('shows an onlooker the story and the prices, with nothing to press', () => {
    const page = panel(roof(), out(), watching)
    expect(words(page)).toContain('Bea was told: “It drips on you.”')
    expect(words(page)).toContain('Mend the roof £80,000')
    expect(page).not.toMatch(/<button[^>]*>[^<]*<span[^>]*>Mend the roof/)
  })
  it('gives nothing away about a car that was put off, and lets the cost be borrowed', () => {
    const outcome = { chosen: 2, result: 'worse' as const, text: 'It can wait, you say.' }
    expect(words(panel(card({ kind: 'car', car: { ...mending, outcome }, taken: true }), player()))).toMatch(/You chose: leave it\. It can wait, you say\. Continue/)
    expect(words(panel(card({ kind: 'car', car: { ...mending, costs: [4000, 100, 0] } }), player({ credit: undefined, rate: 40 })))).toContain('Borrow')
  })
  it('gives the lesson once the car\'s story is over', () => {
    const me = player({ car: { lesson: 'The oil change would have cost £180.' } })
    expect(words(panel(card({ kind: 'car', cost: 9000, taken: true }), me))).toContain('The oil change would have cost £180.')
  })
})

describe('the casino', () => {
  const evening = (patch = {}) => card({ kind: 'casino', title: 'An evening out', casino: casino(patch) })

  it('shows the true odds before a bet, and what each stake would win', () => {
    const page = words(panel(evening(), out({ cash: 50_000 }), { house: 412_000 }))
    for (const part of [
      'Half, 18 in 37, pays 1 to 1', 'A dozen, 12 in 37, pays 2 to 1', 'One number, 1 in 37, pays 35 to 1',
      'Bet £10,000, to win £10,000', 'Bet £80,000, £30,000 short', 'The house tonight £412,000 up', '£100 brings back £97.30 on average', 'Walk away',
    ]) expect(page).toContain(part)
  })
  it('says how a spin went in the same few words, won or lost', () => {
    const spun = (ball: number, won: number) => words(panel(evening({ spins: 3, net: won - 10_000, last: { kind: 'even', on: 1, stake: 10_000, ball, won } })))
    expect(spun(17, 20_000)).toContain('The ball stopped on 17. You had 1 to 18, and won £10,000.')
    expect(spun(19, 0)).toContain('The ball stopped on 19. You had 1 to 18, and lost £10,000.')
  })
  it('stops at the last spin, and leaves with a lesson', () => {
    expect(words(panel(evening({ spins: 0 })))).not.toContain('Bet £')
    const page = words(panel(evening({ spins: 2, net: -30_000, lesson: 'It was never going to be your night.' })))
    expect(page).toContain('You went home £30,000 down. It was never going to be your night.')
    expect(page).toMatch(/Continue$/)
  })
  it('never promises more than an evening can win', () => {
    expect(winOf({ in: 1, pays: 35 } as never, 80_000, 500_000)).toBe(500_000)
    expect(winOf({ in: 1, pays: 35 } as never, 10_000, 500_000)).toBe(350_000)
    expect(words(panel(evening({ most: 30_000 })))).toContain('Bet £40,000, to win £30,000')
    expect(words(panel(evening({ most: 30_000 })))).toContain('One evening can win £30,000 more at most')
  })
  it('takes no more bets once an evening has won all it can', () => {
    const page = words(panel(evening({ most: 0, spins: 2, table: 80_000, net: 1_000_000 })))
    expect(page).toContain('You have won all that one evening can bring. Another bet could only lose.')
    expect(page).toContain('Walk away')
    expect(page).not.toMatch(/Bet (the )?£|to win/)
  })
  it('names what a bet covers', () => {
    expect(placesFor('even').map((on) => covers('even', on))).toEqual(['1 to 18', '19 to 36'])
    expect(placesFor('dozen').map((on) => covers('dozen', on))).toEqual(['1 to 12', '13 to 24', '25 to 36'])
    expect(placesFor('number')).toHaveLength(37)
  })
})

describe('a big deal', () => {
  const offices = (patch: Partial<Card> = {}) => card({
    kind: 'property', title: 'Offices', body: 'Fully let, says the seller.', class: 'office', price: 1_800_000, worth: 1_800_000, cost: 400_000, mortgage: 1_400_000,
    cashflow: 90_000, sayso: true, approach: { pays: 0, fee: 36_000, clues: [] }, ...patch,
  })

  it('says whose word the figures are, by the payday, and offers a survey', () => {
    const page = words(panel(offices()))
    for (const part of ["These figures are the seller's word for it.", 'Pays you each payday £90,000', 'Have it surveyed, £36,000']) expect(page).toContain(part)
    expect(page).not.toMatch(/The Grind|a month|each month/)
  })
  it('never calls a big business a start-up', () => {
    const cafes = (sayso: boolean) => words(panel(offices({ kind: 'business', class: 'cafe', sayso })))
    expect(cafes(true)).not.toContain('Start-ups')
    expect(cafes(false)).toContain('Start-ups sometimes close.')
  })
  it('never speaks of a survey as a check on a stranger, and offers one only while the deal could be bought', () => {
    const offers = [1_700_000] // for a deposit of £300,000
    for (const [cash, patch, surveys] of [[900_000, {}, 1], [900_000, { offers }, 1], [350_000, { offers }, 1], [350_000, {}, 0], [100_000, { offers }, 0]] as const) {
      const page = words(panel(offices(patch as Partial<Card>), out({ cash })))
      expect(page.split('Have it surveyed, £36,000')).toHaveLength(surveys + 1)
      expect(page).not.toMatch(/Not sure\?|Check first|the firm|official register/)
    }
  })
  it('gives what the survey found, once', () => {
    const page = words(panel(offices({ approach: { pays: 0, fee: 36_000, clues: [], check: { clean: false, title: 'Something is wrong', body: 'Nobody has a key.' } } })))
    expect(page).toContain('The survey: something is wrong. Nobody has a key.')
    expect(page).not.toContain('Have it surveyed')
  })
  it('tells the truth once it is bought', () => {
    const snag = 'The tenant is the seller\'s brother.'
    const me = out({ holdings: [holding({ snag, cashflow: 31_500 })] })
    const page = words(panel(offices({ taken: true, snag }), me))
    expect(page).toContain('Bought. It pays you £31,500 each payday, which now comes to £200,000.')
    expect(page).toContain("There was a snag. The tenant is the seller's brother. It pays you £58,500 less than the seller said.")
    expect(page).toContain('Pays you each payday £31,500')
  })
})

describe('reserving a dream', () => {
  const at = (patch: Partial<Player>) => out({ pos: 4, cash: 1_000_000, stamps: stamps(3), ...patch })
  const page = (me: Player, patch: Partial<Card> = {}) => words(panel(card({ kind: 'dream', title: 'Starbonne', cost: 7_000_000 - (me.reserved ?? 0), ...patch }), me))

  it('is offered only when the server says so', () => {
    expect(page(at({}))).not.toContain('Put down')
    expect(page(at({}), { reserve: 700_000 })).toContain('Put down £700,000')
  })
  it('says what is down, and never that the dream is won', () => {
    const read = page(at({ reserved: 700_000 }))
    expect(read).toContain('Reserved, with £700,000 put down.')
    expect(read).not.toContain('You won your dream')
  })
  it('lets it be bought from anywhere once the rest is there', () => {
    const roll = (me: Player) => words(markup(<ActionPanel state={state([me], { phase: 'roll', dreams: [dream] })} me={me} moving={false} />))
    const ready = at({ pos: 9, reserved: 700_000, cash: 6_300_000, stamps: stamps(8) })
    expect(roll(ready)).toContain('Buy Starbonne? You have the stamps, and the £6,300,000 still to pay.')
    expect(roll({ ...ready, cash: 6_299_999 })).not.toContain('Buy Starbonne?')
    expect(roll({ ...ready, reserved: undefined })).not.toContain('Buy Starbonne?')
  })
})
