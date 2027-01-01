import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import advice from '../../../../backend/internal/game/content/advice.json'
import taxWords from '../../../../backend/internal/game/content/tax.json'
import type { Approach, Card, GameState, Letter as Kept } from '../../net/protocol'
import { card, player, state } from '../logic/testState'
import { gistOf, referenceOf, sumsOf } from '../logic/letters'
import { AskedAbout } from '../tax/HiddenAsked'
import { Cards } from '../table/stages/dealt'
import { TheMove } from '../turn/testMove'
import { EnvelopeMark } from './EnvelopeMark'
import { Letter } from './Letter'
import { OldLetter } from './LetterList'
import { LetterSlip } from '../turn/LetterSlip'
import { AllLetters } from './LettersPanel'
import { Stamp } from './Seal'


vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch)

const html = (node: ReactNode) => renderToStaticMarkup(node)
const words = (node: ReactNode) => html(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const me = player()
const bea = player({ id: 'bea', name: 'Bea' })
const panel = (it: Card, patch: Partial<GameState> = {}) => <TheMove state={state([me, bea], { card: it, ...patch })} me={me} />
const LONG = ', which is a long story'.repeat(10)
const HEAD = 'Department of Things You Meant to Open'
const SEAL = 'MINISTRY OF BROWN ENVELOPES'
const doubt: Approach = { pays: 0, fee: 10, clues: [] }
const leaflet = card({ kind: 'tax', from: 'ministry', title: 'A leaflet', body: 'Keep your receipts.', approach: doubt, tax: { answers: ['Keep them', 'Trust your memory'], costs: [40, 0] } })
const borrowed = card({ kind: 'tax', from: 'ministry', title: 'MINISTRY OF BROWN ENVELOPE', body: 'We have found £387.20.', approach: doubt, tax: { answers: ['Pay the release fee', 'Put it in the bin'], costs: [90, 0] } })

describe('the seal', () => {
  it('has its words round it, and gives each one on the page a path of its own', () => {
    const page = html(<><Stamp label="Stamped in red: late" /><Stamp label="Stamped in red: paid" /></>)
    expect(page.split(SEAL)).toHaveLength(3)
    expect(page).toContain('WE DID MENTION IT')
    expect(page).toContain('aria-label="Stamped in red: paid"')
    const ids = [...page.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)
    expect(new Set(ids).size).toBe(4)
    for (const id of ids) expect(page).toContain(`href="#${id}"`)
  })
  it('leaves the small mark to the words beside it', () => expect(html(<EnvelopeMark />)).toContain('aria-hidden="true"'))
})

describe('a letter', () => {
  it('says who it is to, what it is about and how it adds up', () => {
    const page = <Letter to="Bea" title="Your return is due" body="There is a form." stamp="late" sums={sumsOf({ return: { untaxed: 6000, free: 1000, rate: 20, tax: 1000, pot: 200, monthly: 1, fine: 100 } })} />
    for (const part of ['Department of Things You Meant to Open', 'To Bea', `Our reference ${referenceOf('Your return is due')}`, 'There is a form.', 'Set aside £200', 'Left to pay £800', 'Yours, with every patience, The Ministry']) expect(words(page)).toContain(part)
    expect(html(page)).toContain('<h3')
    expect(html(page)).toContain('Stamped in red: late')
  })
  it('has no table where there are no figures, and no stamp unless it was given one', () => {
    expect(html(<Letter to="Bea" title="A" body="B" />)).not.toMatch(/<table|Stamped/)
  })
  it('lists only the figures there are', () => {
    expect(sumsOf({ figures: { tax: 1000, penalty: 300, total: 1300 } }).map(({ label, value }) => `${label} ${value}`)).toEqual(['Tax £1,000', 'Penalty £300', 'In all £1,300'])
  })
})

describe('a card from the Ministry', () => {
  it('lies open on its paper, with one heading', () => {
    const page = html(panel(leaflet))
    expect(page).toContain(HEAD)
    expect(page.match(/<h[1-6]/g)).toHaveLength(1)
    expect(words(panel(leaflet))).toContain('To Marlowe')
  })
  it('is one line to everybody else, the same for a true one and a false one', () => {
    const seen = (it: Card) => words(panel(it, { turnId: 'bea', waiting: ['bea'] }))
    expect(seen(leaflet)).toContain('A letter from the Ministry of Brown Envelopes came for Bea.')
    expect(seen(leaflet)).not.toMatch(/leaflet|receipts|Keep/)
    expect(seen(borrowed)).toBe(seen(leaflet))
  })
  it('never lends its seal to an adviser', () => {
    const page = html(panel(card({ kind: 'tax', title: 'A clever arrangement', body: 'He says it is approved.', tax: { answers: ['Yes', 'No'], costs: [10, 0] } })))
    expect(page).not.toContain(HEAD)
  })
  it('keeps what a friend says off the paper', () => {
    const page = html(panel({ ...leaflet, approach: undefined, vat: 'due', aside: 'A friend says to split it.' }))
    expect(page.indexOf('A friend says')).toBeGreaterThan(page.indexOf('</article>'))
  })
})

describe('a false letter', () => {
  const same = (it: Card) => html(panel({ ...it, title: 'T', body: 'B', tax: { answers: ['One', 'Two'], costs: [40, 0] } }))
  it('looks the same as a real one in everything but its words', () => {
    expect(same(borrowed)).toBe(same(leaflet))
    expect(words(panel(borrowed))).not.toMatch(/false|scam|copied/i)
    expect(words(panel(borrowed))).toContain('Check first, £10')
  })
  it('says what it was, and that a seal can be copied, once it is found out', () => {
    const reveal = { kind: 'scam' as const, title: 'It was a false one', body: 'There was no £387.20.', back: 0, signs: [{ key: 'deadline' as const, text: 'Before midnight', note: 'The hurry was made up.' }] }
    const page = words(panel({ ...borrowed, cost: 90, approach: { ...doubt, reveal }, tax: { ...borrowed.tax!, outcome: { chosen: 1, result: 'kept', text: reveal.body } } }))
    for (const part of ['kept £90', 'It was a false one', 'The hurry was made up.', 'a seal can be copied']) expect(page).toContain(part)
    expect(page.split('There was no £387.20.')).toHaveLength(2)
    expect(page).toMatch(/Carry on$/)
  })
})

it('a paid check is answered above the letter, where it is seen at once', () => {
  const page = words(panel({ ...leaflet, approach: { ...doubt, check: { clean: true, title: 'There is such a ministry', body: 'It is on the list.' } } }))
  expect(page.indexOf('It is on the list.')).toBeLessThan(page.indexOf('Department of Things'))
  expect(page).not.toContain('Check first')
})

it('the private question says the same on the table as in the list', () => {
  const hidden = { things: ['A'], tax: 5000, interest: 0, penalty: 0, total: 5000, later: 9000, laterPoints: 6, asking: true }
  expect(words(<AskedAbout hidden={hidden} act={() => {}} busy={false} />)).toContain(`${advice.asked.title} ${advice.asked.body.replace('{tax}', '£5,000')}`)
})

describe('news from the Ministry', () => {
  it('says what matters beside a way to open it', () => {
    const page = words(<LetterSlip to="Bea" news={{ title: 'A thicker brown envelope', body: `The Ministry has a new shelf${LONG}. That is £300 more. It sounds sorry.` }} />)
    expect(page).toBe('A thicker brown envelope That is £300 more.')
  })
  it('keeps every sum and date, whole', () => {
    expect(gistOf(`You owe the £10.50, and £3 in interest. The adviser has moved${LONG}. Your reputation goes down by 4.`)).toBe('You owe the £10.50, and £3 in interest. Your reputation goes down by 4.')
    expect(gistOf(`It has looked, and moved on. This time it stands${LONG}.`)).toBe('It has looked, and moved on.')
  })
  it('never leaves out what matters in the letters of the game', () => {
    expect(gistOf(taxWords.first.body)).toContain('that costs nothing')
    expect(gistOf(taxWords.chased[1]!.body)).toContain('six months late')
    expect(gistOf(advice.abroad.home.body)).toContain('no tax to pay')
    expect(gistOf(advice.abroad.homeDue)).toContain('taxed as if you had never left')
    expect(gistOf(advice.failed.body.replaceAll(/\{(tax|interest|penalty)\}/g, '£900'))).toContain('You owe the £900')
  })
})

describe('letters that were kept', () => {
  const kept = (patch: Partial<Kept> = {}): Kept => ({ no: 1, round: 7, title: 'A year you had forgotten', body: 'It asks for the tax.', cost: 210, stamp: 'paid', ...patch })
  const list = (letters: Kept[], older?: number) => words(<AllLetters letters={{ letters, older }} state={state([me])} me={me} />)
  it('are listed with their round and what came of them', () => {
    expect(list([kept({ no: 2, title: 'A box', stamp: undefined, false: true }), kept()])).toContain('A box Round 7. A false one A year you had forgotten Unread. Round 7. Paid')
  })
  it('say how many have gone', () => {
    expect(list([kept()], 5)).toContain('5 older letters have gone.')
    expect(list([kept()])).not.toContain('gone')
  })
  it('open as they were', () => {
    const page = words(<OldLetter letter={kept()} state={state([me])} me={me} />)
    for (const part of ['To Marlowe', 'It asks for the tax.', 'Paid £210']) expect(page).toContain(part)
    expect(page).not.toContain('copied')
    expect(words(<OldLetter letter={kept({ false: true })} state={state([me])} me={me} />)).toContain('This was a false one.')
  })
  it('have words for having none, and for waiting', () => {
    expect(list([])).toBe('The Ministry has not written to you yet.')
    expect(words(<AllLetters letters={null} state={state([me])} me={me} />)).toBe('Looking in the drawer.')
  })
})
