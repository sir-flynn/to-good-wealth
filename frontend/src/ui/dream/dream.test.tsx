import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Card, DreamLife, Player } from '../../net/protocol'
import { incomeLines, spendingLines } from '../logic/balanceSheet'
import { isCrowded } from '../logic/decisions'
import { deedGain, dreamSum, soonWords } from '../logic/dreamLife'
import { giftWords } from '../logic/gifts'
import { gift } from '../logic/testLife'
import { card, dream, player, state } from '../logic/testState'
import { SendGift } from '../gifts/SendGift'
import { ChosenDream } from '../../lobby/dreams/ChosenDream'
import { DreamLifeNews } from './DreamLifeNews'
import { TheMove } from '../turn/testMove'
import { DreamOpened } from './DreamOpened'
import { Cards } from '../table/stages/dealt'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const markup = (node: ReactNode) => renderToStaticMarkup(node).replace(/&#x27;/g, "'")
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.:])/g, '$1').trim()
const buttonFor = (html: string, label: string) => [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].find(([, , inside]) => words(inside).startsWith(label))

const star = { ...dream, day: 'You wake to gulls.', brings: 'Twice, somebody offers a fifth more.' }
const life = (patch: Partial<DreamLife> = {}): DreamLife => ({ paydays: 2, did: [], soon: [], ...patch })
const owner = (patch: Partial<Player> = {}) => player({ ring: 'outer', cash: 900_000, dreamTurn: 1, dreamLife: life(), ...patch })
const panel = (me: Player, patch: Parameters<typeof state>[1] = {}, others: Player[] = []) => markup(<TheMove state={state([me, ...others], { dreams: [star], turnNo: 5, ...patch })} me={me} />)

describe('choosing a dream', () => {
  it('shows a day of the life, and then what it brings', () => {
    const page = words(markup(<ChosenDream dream={star} others={[]} onSurprise={() => {}} />))
    expect(page).toContain('You wake to gulls. What it brings. Twice, somebody offers a fifth more.')
  })
  it('leaves both out for a server that sends neither', () => {
    expect(words(markup(<ChosenDream dream={dream} others={[]} onSurprise={() => {}} />))).not.toContain('What it brings')
  })
})

describe('on the day a dream is bought', () => {
  const bought = card({ kind: 'dream', title: 'Starbonne', taken: true })
  it('tells its owner what it will do from now on', () => {
    expect(words(panel(owner({ pos: 4, dreamTurn: 5 }), { card: bought }))).toContain('From now on: Twice, somebody offers a fifth more.')
  })
  it('promises nothing of the sort to anybody else', () => {
    const ada = owner({ id: 'ada', name: 'Ada', pos: 4, dreamTurn: 5 })
    const me = player({ ring: 'outer' })
    expect(words(panel(me, { turnId: 'ada', waiting: ['ada', 'me'], card: bought }, [ada]))).not.toContain('From now on')
  })
})

describe('when it does something', () => {
  const news = owner({ dreamLife: life({ news: 'A film crew has borrowed the sunset.' }) })
  it('says so at the start of a turn, with a way to go and look', () => {
    const page = panel(news, { phase: 'roll' })
    expect(words(page)).toContain('A film crew has borrowed the sunset.')
    expect(words(page)).toContain('Read the news')
    const read = markup(<DreamLifeNews me={news} />) // in the card that is dealt then
    expect(words(read)).toContain('A film crew has borrowed the sunset. Go and look')
    expect(buttonFor(read, 'Go and look')?.[1]).not.toContain('aria-pressed') // its words change instead
    expect(words(panel(owner(), { phase: 'roll' }))).not.toContain('Read the news')
  })
  it('counts as news that takes some reading', () => {
    expect(isCrowded(state([news], { phase: 'roll' }), news)).toBe(true)
  })
})

describe('what it has done and will do', () => {
  const page = (patch: Partial<DreamLife>) => words(markup(<DreamOpened state={state([owner()], { dreams: [star] })} me={owner({ dreamLife: life(patch) })} onClose={() => {}} />))
  it('is there once there is a dream to tell of', () => {
    expect(page({})).toContain('What it has done')
    expect(words(markup(<DreamOpened state={state([player({ ring: 'outer' })], { dreams: [star] })} me={player({ ring: 'outer' })} onClose={() => {}} />))).not.toContain('What it has done')
  })
  it('tells what it has done, newest first, and what is to come', () => {
    const read = page({
      money: 66_000, points: 1,
      did: [{ turn: 3, text: 'They cut your line.', money: 66_000 }, { turn: 5, text: 'A bench has your name on it.', points: 1 }],
      soon: [{ text: 'A wrong answer, crossed out for you', left: 2 }, { in: 1, text: 'The film opens' }, { in: 4, text: 'A charter' }],
    })
    expect(read).toContain('So far it has brought in or saved you £66,000, and added 1 point to your reputation.')
    expect(read.indexOf('A bench')).toBeLessThan(read.indexOf('They cut'))
    expect(read).toContain('A wrong answer, crossed out for you 2 left The film opens at your next payday A charter in 4 paydays')
  })
  it('is honest before and after', () => {
    expect(page({})).toContain('Nothing yet.')
    expect(page({})).toContain('nothing more up its sleeve')
    expect(dreamSum(life({ money: -13_000 }))).toBe('So far it has cost you £13,000.')
    expect(dreamSum(life())).toBeNull()
    expect(deedGain({ money: 5000, points: -1 })).toBe('+£5,000, -1 reputation')
    expect(soonWords({ text: '' })).toBe('')
  })
})

describe('its picture, opened', () => {
  const open = (me: Player, patch: Partial<typeof star> = {}) => words(markup(<DreamOpened state={state([me], { dreams: [{ ...star, ...patch }] })} me={me} onClose={() => {}} />))
  it('has what it costs here, its worth, what it brings and how far it is', () => {
    const read = open(player({ ring: 'outer', cash: 900_000, pos: 2 }))
    expect(read).toContain('£7,000,000 deposit and 8 stamps Worth £22m in this game')
    expect(read).toContain('£900,000 of £7,000,000')
    expect(read).toContain('0 of 8 stamps')
    expect(read).toContain('2 spaces ahead. You buy it there.')
    expect(read).toContain('What it brings Twice, somebody offers a fifth more.')
    expect(read).toContain('See your dream')
  })
  it('counts what is put down, and today’s price when that is lower', () => {
    const read = open(player({ ring: 'outer', cash: 900_000, reserved: 600_000 }), { now: 6_000_000 })
    expect(read).toContain('£6,000,000 deposit and 8 stamps It was £7,000,000.')
    expect(read).toContain('£1,500,000 of £6,000,000 £600,000 of it is put down already.')
  })
  it('says that The Grind comes first, and nothing of spaces there', () => {
    const read = open(player())
    expect(read).toContain('First you leave The Grind.')
    expect(read).not.toContain('ahead')
  })
  it('tells what it did once it is theirs, and asks for nothing more', () => {
    const read = open(owner({ dreamLife: life({ paydays: 1, money: 66_000, did: [{ turn: 3, text: 'They cut your line.', money: 66_000 }], soon: [{ in: 1, text: 'The film opens' }] }) }))
    expect(read).toContain('You wake to gulls.')
    expect(read).toContain('Yours, with 1 payday since')
    expect(read).toContain('They cut your line. +£66,000')
    expect(read).toContain('The film opens at your next payday')
    expect(read).not.toContain('deposit')
  })
  it('opens with nothing in it from an older server, and with no dream at all', () => {
    expect(open(owner({ dreamLife: undefined }), { brings: undefined, day: undefined })).toContain('Yours')
    expect(open(player({ dreamId: '' as never }))).toContain('You have not chosen a dream.')
  })
})

describe('what it pays', () => {
  const sum = (lines: { value: number }[]) => lines.reduce((all, { value }) => all + value, 0)
  it('has a line of its own that adds up with the rest', () => {
    const paid = owner({ outerIncome: 100_000, dreamLife: life({ pays: 5000, paysFor: 'Film crews' }) })
    expect(incomeLines(paid)).toContainEqual(expect.objectContaining({ label: 'Film crews', value: 5000 }))
    expect(sum(incomeLines(paid)) - sum(spendingLines(paid))).toBe(105_000)
    const costs = owner({ outerIncome: 100_000, dreamLife: life({ pays: -4000, paysFor: 'Hay' }) })
    expect(spendingLines(costs)).toContainEqual(expect.objectContaining({ label: 'Hay', value: 4000 }))
    expect(sum(incomeLines(costs)) - sum(spendingLines(costs))).toBe(96_000)
  })
})

describe('on a card', () => {
  const ask: Card = card({ kind: 'publicity', title: 'A question', body: 'Well?', publicity: { answers: ['Yes', 'No', 'Perhaps'], struck: 1 }, help: 'Somebody who knows has crossed one out.' })
  it('crosses out a wrong answer, which stays to be read and cannot be given', () => {
    const page = panel(owner(), { card: ask })
    expect(words(page)).toContain('Somebody who knows has crossed one out.')
    expect(buttonFor(page, 'No, crossed out')?.[1]).toContain('aria-disabled="true"')
    expect(buttonFor(page, 'Yes')?.[1]).not.toContain('aria-disabled')
  })
  it('does the same where answers have a price', () => {
    const priced = { ...ask, kind: 'problem' as const, publicity: { ...ask.publicity!, costs: [500, 200, 0], problem: { group: 'town' as const, name: 'The town', size: 1, why: 'you are here' } } }
    const page = panel(owner(), { card: priced })
    expect(buttonFor(page, 'No, crossed out')?.[1]).toContain('aria-disabled="true"')
    expect(buttonFor(page, 'Yes')).toBeDefined()
  })
  it('lets its owner answer what it asks, and shows how that went', () => {
    const favour = { answers: ['Say yes', 'Leave it'], costs: [33_000, 0] }
    const asks = card({ kind: 'favour', title: 'Bins', body: 'It is about the bins.', favour })
    const page = panel(owner(), { card: asks })
    expect(words(page)).toContain('Say yes. £33,000')
    expect(words(page)).toContain('Leave it. Free')
    const done = { ...asks, taken: true, favour: { ...favour, outcome: { chosen: 0, result: 'done' as const, text: 'They sent a cake.', paid: 33_000 } } }
    expect(words(panel(owner(), { card: done }))).toContain('You chose: say yes, for £33,000. They sent a cake.')
  })
})

describe('a seat in the box', () => {
  it('is a present that costs nothing and leaves nothing to choose', () => {
    expect(giftWords(gift({ kind: 'seat', ornament: undefined })).what).toBe('A seat in their box at the stadium')
    const bea = player({ id: 'bea', name: 'Bea' })
    const me = owner({ giving: [{ toId: 'bea', kind: 'seat', cost: 0 }] })
    expect(words(markup(<SendGift state={state([me, bea])} me={me} to={bea} />))).toBe('Send Bea a present')
  })
})
