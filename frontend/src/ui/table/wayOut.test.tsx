import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { player, race, score, stamps, state } from '../logic/testState'
import { placesFor } from './places'
import { publicPlayer, wayOf } from './public'
import { Seats } from './Seats'
import { PlacesContext } from './usePlaces'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const money = (passive: number, expenses: number) => ({ passive, expenses, income: 0, cashflow: 0 })
const me = player({ name: 'Ada', finances: money(760, 1305) })
const bea = (patch: Partial<Player> = {}) => player({ id: 'bea', name: 'Bea', finances: money(500, 2000), ...patch })
const draw = (game: GameState, [width, height] = [1366, 768]) => renderToStaticMarkup(
  <PlacesContext value={{ width, height, places: placesFor(width, height, { seats: game.players.length }) }}><Seats state={game} me={game.players[0]} slips={[]} onOpen={() => {}} /></PlacesContext>)
const seen = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const said = (html: string) => [...html.matchAll(/aria-label="([^"]*)"/g)].map(([, label]) => label).join(' | ')
const bars = (html: string) => [...html.matchAll(/scaleX\(([\d.]+)\)/g)].map(([, part]) => Number(part))

it('shows on each card how far passive income has come, for oneself and for the others', () => {
  const html = draw(state([me, bea()]))
  expect(seen(html)).toContain('£760 of £1,305')
  expect(seen(html)).toContain('£500 of £2,000')
  expect(seen(html)).not.toContain('The Grind')
  expect(bars(html)).toEqual([0.582, 0.25])
  expect(said(html)).toContain('in The Grind, passive income £760 of £1,305 expenses')
  expect(said(html)).toContain('passive income £500 of £2,000 expenses')
})

it('shows the points towards the flag outside The Grind in the same way', () => {
  const html = draw(state([player({ ring: 'outer' }), bea({ ring: 'outer' })], { race: race({ flag: 80 }), scores: [score('bea', 'Bea', { total: 95 }), score('me', 'Ada', { total: 55 })] }))
  expect(seen(html)).toContain('55 of 80')
  expect(seen(html)).toContain('95 of 80')
  expect(bars(html)).toEqual([0.687, 1])
  expect(said(html)).toContain('55 points of the 80 for the flag')
})

it.each([[1366, 768], [960, 560]])('keeps its words short enough for a card at %d by %d', (...size) => {
  for (const [passive, expenses] of [[-1250, 12_305], [1_234_567, 1_305_000], [-1_234_567, 7_305_000], [123_456, 234_567], [2_140, 2_050], [0, 0]]) {
    const html = draw(state([player({ finances: money(passive, expenses), stamps: stamps(12) })]), size)
    const figures = /data-sums[^>]*>([^<]*)</.exec(html)![1]
    expect(figures).toMatch(/^-?£[\d.,]+[km]? ?(of|\/) ?£[\d.,]+[km]?$/)
    expect(figures.length, figures).toBeLessThanOrEqual(size[0] === 960 ? 16 : 20)
    expect(bars(html)[0]).toBeGreaterThanOrEqual(0)
    expect(bars(html)[0]).toBeLessThanOrEqual(1)
  }
})

it('shortens the sums of a narrow card before they reach its edge, as they were measured in the page', () => {
  const at960 = (passive: number, expenses: number) => /data-sums[^>]*>([^<]*)</.exec(draw(state([player({ finances: money(passive, expenses) })]), [960, 560]))![1]
  expect([at960(820, 2050), at960(1305, 1450), at960(0, 2310), at960(1_234_567, 1_371_741), at960(-1_234_567, 7_305_000)]).toEqual(['£820 / £2,050', '£1,305/£1,450', '£0 of £2,310', '£1.2m/£1.4m', '-£1.2m/£7.3m'])
})

it('never says of somebody else that they are nearer than the server tells, and leaves the end of their bar open', () => {
  const near = money(1305, 1450) // as the server sends whoever covers nine tenths or all of it
  expect(wayOf(publicPlayer(bea({ finances: near })), false)).toEqual({ part: 0.9, percent: 90, more: true })
  expect(wayOf(publicPlayer(bea({ finances: near })), true)).toEqual({ part: 0.9, percent: 90, more: false })
  const html = draw(state([me, bea({ finances: near })]))
  expect(html.match(/data-more/g)).toHaveLength(1)
  expect(seen(html)).toContain('90% or more')
  expect(said(html)).toContain('passive income covers 90% of their expenses or more')
  expect(html).not.toContain('£1,450')
})

it('has room for who is away beside the figures', () => {
  const html = draw(state([me, bea({ connected: false })]))
  expect(seen(html)).toMatch(/£500 of £2,000.*(Gone|Disconnected)/)
})

it.each([[390, 844], [320, 568], [844, 390]])('has a bar for everybody on a phone of %d by %d, and all of it in words', (...size) => {
  const html = draw(state([me, bea()]), size)
  expect(bars(html)).toEqual([0.582, 0.25])
  expect(said(html)).toContain('passive income £500 of £2,000 expenses')
})
