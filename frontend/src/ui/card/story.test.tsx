import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Card } from '../../net/protocol'
import { card, player, state } from '../logic/testState'
import { CardStage } from './CardStage'

const screen = vi.hoisted(() => {
  const screen = { short: true }
  globalThis.matchMedia = ((query: string) => ({ matches: query.includes('max-height') && screen.short, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
  return screen
})

const page = (more: Partial<Card>) => {
  const me = player()
  const shown = card({ id: 'd', title: 'Flat', body: 'The agent keeps his hand over the ceiling.', ...more })
  return renderToStaticMarkup(<CardStage card={shown} state={state([me], { card: shown })} me={me} act={() => {}} busy={false} />)
}
const deal = { kind: 'property', class: 'flat', price: 60_000, mortgage: 57_000, cashflow: 200, cost: 3000 } as const

it('has a button for the story wherever a short screen leaves the story out', () => {
  for (const more of [deal, { kind: 'shares', price: 10, cashflow: 0 }, { kind: 'bill', cost: 100 }] as Partial<Card>[]) {
    expect(page(more)).toMatch(/<header.*aria-expanded="false"[^>]*>The story.*<\/header>/)
    expect(page(more)).toContain('The agent keeps his hand over the ceiling.')
  }
})

it('has none where the story is always there', () => {
  screen.short = false
  expect(page(deal)).not.toContain('>The story')
  screen.short = true
  expect(page({ ...deal, sayso: true })).not.toContain('>The story')
})
