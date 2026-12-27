import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Craze, CrazeCard, GameState, Legacy, Player } from '../../net/protocol'
import { card, player, state } from '../logic/testState'
import { WinScreen } from '../over/WinScreen'
import { ActionPanel } from '../turn/ActionPanel'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const markup = (node: ReactNode) => renderToStaticMarkup(node).replace(/&#x27;/g, "'")
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim()
const buttons = (html: string) => [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].map(([, attributes, inside]) => ({ attributes, words: words(inside) }))

const craze: Craze = { name: 'The Plain Bill', caption: '', minutes: 15, left: 3, past: [] }
const face: CrazeCard = {
  step: 1, how: 'Your time doubles if you give people something.',
  ladder: [
    { minutes: 15, name: '15 minutes', worth: 'nothing yet' }, { minutes: 30, name: '30 minutes', worth: '£3,000' },
    { minutes: 60, name: 'An hour', worth: '£6,000' }, { minutes: 120, name: 'For good', worth: '£10,000' },
  ],
  answers: [
    { label: 'Set it up', detail: 'Costs £1,500. Your time doubles', cash: -1500 },
    { label: 'Do the sofas', detail: 'You get £1,000', cash: 1000 },
    { label: 'Be home by six', detail: 'It ends here', cash: 0 },
  ],
}
const asked = card({ kind: 'craze', title: 'You are everywhere', body: 'Somebody filmed it.', craze: face })
const bea = player({ id: 'bea', name: 'Bea' })
const panel = (me: Player, patch: Partial<GameState>, others = [bea]) => markup(<ActionPanel state={state([me, ...others], patch)} me={me} moving={false} />)

describe('a turn of fame', () => {
  it('tells the story, then the rule, the clock and what it is worth, then every answer with its price', () => {
    const page = words(panel(player({ craze }), { card: asked }))
    const order = ['Somebody filmed it.', 'Your time doubles if', '15 minutes', 'Worth nothing yet. At 30 minutes: £3,000.', 'Set it up', 'Do the sofas', 'Be home by six'].map((part) => page.indexOf(part))
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(order).not.toContain(-1)
  })
  it('marks the present rung for a screen reader', () => {
    expect(panel(player({ craze: { ...craze, minutes: 60 } }), { card: asked })).toMatch(/aria-current="step"[^>]*>(?:(?!<li).)*An hour/)
  })
  it('greys an answer they cannot afford, says how much is missing and offers the loan', () => {
    const poor = player({ cash: 900, craze })
    const [setUp, sofas, , borrow] = buttons(panel(poor, { card: asked })).filter(({ words: said }) => said !== '?')
    expect(setUp.attributes).toContain('aria-disabled="true"')
    expect(setUp.words).toContain('£600 short')
    expect(sofas.attributes).not.toContain('disabled="true"')
    expect(borrow.words).toBe('Borrow £1,000 for £100 a month')
    const outside = words(panel({ ...poor, ring: 'outer' }, { card: asked }))
    expect(outside).toContain('There are no loans in The Good Life.')
    expect(outside).not.toContain('Borrow')
    expect(panel(player({ cash: 1500, craze }), { card: asked })).not.toContain('aria-disabled')
  })
  it('puts the result first once answered, and the question goes', () => {
    const outcome = { chosen: 0, before: 15 as const, minutes: 30 as const, doubled: true, text: 'You call it the Plain Bill.', why: 'A clip is over in a minute.' }
    const answered = { ...asked, taken: true, craze: { ...face, outcome } }
    const me = player({ craze: { ...craze, minutes: 30, left: 2 } })
    const page = words(panel(me, { card: answered }))
    for (const part of ['Your time doubles: 30 minutes.', 'You chose: Set it up. It cost £1,500.', 'You call it the Plain Bill.', 'A clip is over in a minute.', 'Continue']) expect(page).toContain(part)
    expect(page).not.toMatch(/Somebody filmed it|Bought/)
  })
  it('shows everybody else the same card with nothing to press', () => {
    const now = { card: asked, turnId: 'bea', waiting: ['bea'] }
    const page = panel(player(), now, [{ ...bea, craze }])
    for (const part of ['Somebody filmed it.', 'Bea has 15 minutes of fame, and three turns left to use it.', 'Set it up. Costs £1,500. Your time doubles.', 'Waiting for Bea']) expect(words(page)).toContain(part)
    expect(buttons(page).filter(({ words: said }) => said !== '?')).toEqual([])
  })
  it('is announced before the roll, in place of the usual aim', () => {
    const page = words(panel(player({ craze: { ...craze, minutes: 60, left: 1 } }), { phase: 'roll' }))
    expect(page).toContain('You have an hour of fame, and one turn left to use it.')
    expect(page).not.toContain('Roll to move.')
  })
})

describe('the gift', () => {
  const legacy: Legacy = { name: 'The Plain Bill', line: '', by: 'Bea', byId: 'bea', colour: '', turn: 1, saved: 325 }

  it('is told to the whole table, over whatever else is going on', () => {
    const page = words(panel(player(), { phase: 'roll', legacy }))
    for (const part of ['Bea has changed the rules', 'The Plain Bill belongs to everybody now.', 'Half is all anybody pays', '20 points go to Bea', 'Carry on']) expect(page).toContain(part)
    expect(page).not.toContain('Your turn')
    expect(words(panel(player(), { phase: 'roll', legacy, turnNo: 9 }))).toContain('Your turn')
  })
  it('says what it took off a bill, to whoever paid and to everybody else', () => {
    const bill = { legacy, turnNo: 9, card: card({ title: 'The boiler', cost: 325, saved: 325 }) }
    expect(words(panel(player(), bill))).toContain('The Plain Bill saved you £325.')
    expect(words(panel(player(), { ...bill, turnId: 'bea', waiting: ['bea'] }))).toContain('The Plain Bill saved Bea £325.')
  })
  it('is on the final screen, whoever won', () => {
    const over = state([player(), bea], { phase: 'over', winnerId: 'me', legacy })
    expect(words(markup(<WinScreen state={over} myId="me" />))).toContain('Bea started it, and it saved this table £325.')
  })
})
