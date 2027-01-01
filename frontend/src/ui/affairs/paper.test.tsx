import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Card, CrazeCard, GameState, RowCard } from '../../net/protocol'
import { formOf } from '../logic/formOf'
import { casino, mending } from '../logic/testLife'
import { card, player, state } from '../logic/testState'
import { FORMS } from '../table/forms'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const craze = { name: 'The Plain Bill', caption: '', minutes: 30 as const, left: 2, past: [] }
const face: CrazeCard = { step: 2, how: 'One of these doubles the time.', ladder: [{ minutes: 30, name: '30 minutes', worth: '£1,500 if sold' }], answers: [{ label: 'Take every one', detail: 'You get £1,000', cash: 1000 }, { label: 'Put the price up', detail: 'You get £750', cash: 750 }] }
const row: RowCard = { rowId: 'r', step: 'contract', answers: [{ label: 'Sign it', now: -150, each: 50, if: 0 }, { label: 'No, thank you', now: 0, if: 0 }] }
const priced = { answers: ['Pay', 'Leave it'], costs: [100, 0] }
const remi = { name: 'Remi', job: 'cook', status: 'seeing' as const, since: 1, clues: ['Remi hums.'], wedding: 1000 }
const clues = [{ key: 'promise' as const, text: 'guaranteed' }, { key: 'contact' as const, text: 'A call you did not expect' }]

/** One of each that is asked as something about people. */
const ASKED: Partial<Card>[] = [
  { kind: 'approach', cost: 900, approach: { pays: 1800, fee: 100, clues } }, { kind: 'publicity', publicity: { answers: ['Post it', 'Go to bed'] } }, { kind: 'problem', publicity: priced }, { kind: 'caller', publicity: priced },
  { kind: 'repair', repair: mending }, { kind: 'car', car: mending }, { kind: 'favour', favour: mending }, { kind: 'tax', tax: mending }, { kind: 'hobby', hobby: { ...mending, id: 'bees', join: 1, monthly: 1, all: 6, kit: 1, gives: 'Honey.' } },
  { kind: 'row', row }, { kind: 'craze', craze: face }, { kind: 'casino', casino: casino({ stakes: [100] }) }, { kind: 'meeting', partner: remi }, { kind: 'last' },
]
const bea = player({ id: 'bea', name: 'Bea', craze })
const drawn = (it: Partial<Card>, patch: Partial<GameState> = {}) => {
  const me = player({ cash: 200_000, craze })
  const made = card({ title: 'A matter', body: 'It says what it says.', ...it })
  const now = state([me, bea], { card: made, ...patch })
  const Form = FORMS[formOf(made, now)]
  return renderToStaticMarkup(<Form card={made} state={now} me={me} act={() => {}} busy={false} />)
}
const pressed = (html: string) => html.match(/<button(?![^>]*aria-label="What is)[^>]*>/g) ?? []

describe.each(ASKED.map((it) => [it.kind, it] as const))('a card of kind %s', (_, it_) => {
  it('lies on paper with its words, and no answer is dearer-looking than another', () => {
    const page = drawn(it_)
    expect(page).toContain('data-paper')
    expect(page).toContain('It says what it says.')
    expect(pressed(page).length).toBeGreaterThan(1)
    expect(page).not.toContain('button-primary')
  })
  it('gives the others nothing to press', () => {
    const page = drawn(it_, { turnId: 'bea', waiting: ['bea'] })
    expect(page.replace(/&#x27;/g, "'")).toContain("Bea's card")
    expect(page.match(/<button/g)).toBeNull()
  })
})

it('has the one solid button once there is nothing left to answer', () => {
  const settled: Partial<Card>[] = [
    { kind: 'repair', taken: true, repair: { ...mending, outcome: { chosen: 0, result: 'mended', text: 'It is dry.' } } },
    { kind: 'approach', cost: 900, taken: true, approach: { pays: 1800, fee: 100, clues, reveal: { kind: 'paid', title: 'Genuine', body: '', back: 1800, signs: [] } } },
    { kind: 'casino', taken: true, casino: casino({ spins: 0, lesson: 'Luck.' }) },
    { kind: 'meeting', taken: true, partner: remi },
  ]
  for (const it_ of settled) expect(pressed(drawn(it_)).filter((button) => button.includes('button-primary'))).toHaveLength(1)
})

it('tells a stranger\'s price, what they say comes back and how sure they are, and marks none of it', () => {
  const page = drawn(ASKED[0]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  for (const part of ['£900 to pay now', '£1,800 they say you get back', 'They say it is ? Guaranteed', 'How you heard ? A call you did not expect']) expect(page).toContain(part)
})
