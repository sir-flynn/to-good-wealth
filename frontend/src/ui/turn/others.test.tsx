import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Announcer } from '../common/Announcer'
import { card, holding, player, state } from '../logic/testState'
import { idleWords } from './idle'
import { Waiting } from './Waiting'
import { WatchCard } from './WatchCard'

const NOW = 1_000_000
beforeEach(() => { vi.useFakeTimers({ now: NOW }) })
afterEach(() => { vi.useRealTimers() })

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const me = player()
const bea = player({ id: 'bea', name: 'Bea', colour: '#D9B36C' })
const theirs = { turnId: 'bea', waiting: ['bea'] }

it('says in their colour that somebody is choosing, and no longer once they have chosen', () => {
  const html = renderToStaticMarkup(<Waiting state={state([me, bea], { ...theirs, card: card({ kind: 'business' }) })} myId="me" />)
  expect(html).toContain('background:#D9B36C')
  expect(html).toContain('<bdi>Bea</bdi> is choosing')
  expect(words(<Waiting state={state([me, bea], { ...theirs, card: card({ kind: 'business', taken: true }) })} myId="me" />)).toBe('Waiting for Bea')
})

it('says of a bill, and of whatever is private, no more than that they are waited for', () => {
  for (const shown of [card({ kind: 'bill', cost: 560 }), card({ kind: 'payday' }), card({ kind: 'tax', from: 'ministry' }), card({ kind: 'approach', from: 'ministry' }), card({ kind: 'caller' }), card({ kind: 'sealed', title: '' })])
    expect(words(<Waiting state={state([me, bea], { ...theirs, card: shown })} myId="me" />)).toBe('Waiting for Bea')
})

it('takes the colour of nobody while several are waited for', () => {
  const cal = player({ id: 'cal', name: 'Cal', colour: '#7FA3C7' })
  const html = renderToStaticMarkup(<Waiting state={state([me, bea, cal], { ...theirs, waiting: ['bea', 'cal'], card: card({}) })} myId="me" />)
  expect(html).toContain('Waiting for Bea and Cal')
  expect(html).not.toMatch(/<p[^>]*background/)
})

it('counts the last twenty seconds of an own move, and says what silence does', () => {
  const now = (seconds: number) => words(<Waiting state={state([me], { card: card({ kind: 'business', cost: 100 }), deadline: NOW + seconds * 1000 })} myId="me" />)
  expect(now(21)).toBe('')
  expect(now(14)).toBe('14 seconds left Say nothing, and it is left.')
  expect(now(1)).toContain('1 second left')
})

it('says twice to a screen reader that time is running out, and only to whoever is waited for', () => {
  const said = (seconds: number, patch = {}) => words(<Announcer state={state([me, bea], { phase: 'roll', deadline: NOW + seconds * 1000, ...patch })} myId="me" moving={false} />)
  expect(said(30)).not.toContain('left.')
  expect(said(19)).toContain('20 seconds left.')
  expect(said(11)).toContain('20 seconds left.')
  expect(said(9)).toContain('10 seconds left.')
  expect(said(9, theirs)).not.toContain('left.')
})

it('tells what the server does for somebody who says nothing', () => {
  const on = (shown: Parameters<typeof card>[0], who = me) => idleWords(state([who], { card: card(shown) }), who)
  expect(idleWords(state([me], { phase: 'roll' }), me)).toContain('the dice are rolled')
  expect(idleWords(state([me], { phase: 'choose' }), me)).toContain('a small deal')
  expect(on({ kind: 'last' })).toContain('kept running')
  expect(on({ kind: 'market', class: 'flat' }, player({ holdings: [holding()] }))).toContain('you keep what you have')
  expect(on({ kind: 'bill', cost: 100 })).toBe('Then the game goes on.')
})

it('draws nothing of a card whose player has left', () => {
  expect(words(<WatchCard card={card({ title: 'A bill' })} state={state([me], { turnId: 'gone' })} />)).toBe('')
})
